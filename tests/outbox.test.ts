import { beforeEach, describe, expect, it, vi } from "vitest";

// Fake Supabase admin client
type Row = Record<string, unknown>;
const state = {
  sentToday: 0,
  batches: [] as Row[][],
  updates: [] as { id: string; patch: Row }[],
  claimedSizes: [] as number[],
  staleCalls: [] as { col: string; value: string; args: unknown[] }[],
};

vi.mock("../lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ gte: async () => ({ count: state.sentToday }) }) }),
      update: (patch: Row) => ({
        eq: (col: string, id: string) => {
          if (col === "id") state.updates.push({ id, patch });
          // rantai .lt() dipakai untuk melewati antrean basi
          return Object.assign(Promise.resolve({ error: null }), {
            lt: async (...args: unknown[]) => {
              state.staleCalls.push({ col, value: id, args });
              return { error: null };
            },
          });
        },
      }),
    }),
    rpc: async (_fn: string, args: { batch_size: number }) => {
      state.claimedSizes.push(args.batch_size);
      return { data: state.batches.shift() ?? [], error: null };
    },
  }),
}));

const sendMail = vi.fn();
vi.mock("../lib/email/transport", () => ({ sendMail: (m: unknown) => sendMail(m) }));

import { processOutbox } from "../lib/email/process-outbox";

const ENV = {
  SMTP_HOST: "smtp.test",
  SMTP_USER: "u",
  SMTP_PASS: "p",
  EMAIL_FROM: "RW <rw@test.id>",
  NEXT_PUBLIC_APP_URL: "https://rw.test",
  EMAIL_TOKEN_SECRET: "s3cret",
  EMAIL_DAILY_LIMIT: "10",
};

const row = (id: string, attempts = 1, over: Row = {}): Row => ({
  out_id: id,
  out_email: `${id}@test.id`,
  out_name: "Siti Hartini",
  out_user_id: "11111111-1111-4111-8111-111111111111",
  out_type: "announcement",
  out_title: `Judul ${id}`,
  out_message: "Isi",
  out_ref: "22222222-2222-4222-8222-222222222222",
  out_attempts: attempts,
  ...over,
});

beforeEach(() => {
  Object.assign(process.env, ENV);
  state.sentToday = 0;
  state.batches = [];
  state.updates = [];
  state.claimedSizes = [];
  state.staleCalls = [];
  sendMail.mockReset();
});

describe("processOutbox", () => {
  it("tidak melakukan apa-apa bila SMTP belum dikonfigurasi", async () => {
    delete process.env.SMTP_HOST;
    const res = await processOutbox();
    expect(res.disabled).toBe(true);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("melewati email pending yang sudah lebih dari 3 hari", async () => {
    await processOutbox();
    expect(state.staleCalls).toHaveLength(1);
    expect(state.staleCalls[0]).toMatchObject({ col: "status", value: "pending" });
    expect(state.staleCalls[0].args[0]).toBe("created_at");
  });

  it("mengirim semua baris & menandai 'sent'", async () => {
    state.batches = [[row("a"), row("b")]];
    sendMail.mockResolvedValue(undefined);
    const res = await processOutbox();
    expect(res).toMatchObject({ sent: 2, failed: 0, retried: 0 });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(state.updates.filter((u) => u.patch.status === "sent").map((u) => u.id).sort()).toEqual(["a", "b"]);
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe("a@test.id");
    expect(mail.subject).toContain("Judul a");
    expect(mail.unsubscribeUrl).toContain("https://rw.test/api/unsubscribe?token=");
    expect(mail.html).toContain("https://rw.test/unsubscribe?token=");
  });

  it("gagal kirim → kembali 'pending' dengan jeda (retry), bukan hilang", async () => {
    state.batches = [[row("a", 2)]];
    sendMail.mockRejectedValue(new Error("421 try later"));
    const res = await processOutbox();
    expect(res).toMatchObject({ sent: 0, retried: 1, failed: 0 });
    const u = state.updates[0];
    expect(u.patch.status).toBe("pending");
    expect(u.patch.last_error).toContain("421");
    expect(new Date(u.patch.send_after as string).getTime()).toBeGreaterThan(Date.now() + 15 * 60_000); // 2² × 5 = 20 menit
  });

  it("menyerah (failed) setelah 5 percobaan", async () => {
    state.batches = [[row("a", 5)]];
    sendMail.mockRejectedValue(new Error("550 rejected"));
    const res = await processOutbox();
    expect(res).toMatchObject({ failed: 1, retried: 0 });
    expect(state.updates[0].patch.status).toBe("failed");
  });

  it("satu email gagal tidak menghentikan yang lain", async () => {
    state.batches = [[row("a"), row("b"), row("c")]];
    sendMail.mockImplementation(async (m: { to: string }) => {
      if (m.to === "b@test.id") throw new Error("boom");
    });
    const res = await processOutbox();
    expect(res.sent).toBe(2);
    expect(res.retried).toBe(1);
  });

  it("melewati baris tanpa alamat/judul (notifikasi sudah dihapus)", async () => {
    state.batches = [[row("a", 1, { out_email: null }), row("b", 1, { out_title: null })]];
    const res = await processOutbox();
    expect(sendMail).not.toHaveBeenCalled();
    expect(res.sent).toBe(0);
    expect(state.updates.every((u) => u.patch.status === "skipped")).toBe(true);
  });

  it("menghormati kuota harian: berhenti & batch dibatasi sisa kuota", async () => {
    state.sentToday = 8; // limit 10 → sisa 2
    state.batches = [[row("a"), row("b")]];
    sendMail.mockResolvedValue(undefined);
    await processOutbox({ batchSize: 25 });
    expect(state.claimedSizes[0]).toBe(2);
  });

  it("kuota habis → tidak mengklaim apa pun", async () => {
    state.sentToday = 10;
    state.batches = [[row("a")]];
    const res = await processOutbox();
    expect(res.quotaReached).toBe(true);
    expect(state.claimedSizes).toHaveLength(0);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("memproses beberapa batch sampai antrean kosong", async () => {
    state.batches = [[row("a")], [row("b")]];
    sendMail.mockResolvedValue(undefined);
    const res = await processOutbox({ batchSize: 1 });
    expect(res.sent).toBe(2);
  });
});
