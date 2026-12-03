import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ after: (fn: () => unknown) => void fn() }));

import { runTriage } from "../lib/ai/triage";
import { consumeAi, aiErrorMessage } from "../lib/ai/guard";
import { AiError } from "../lib/ai/provider";

const okBody = (obj: unknown) =>
  new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(obj) } }] }), { status: 200 });

/** Client Supabase tiruan yang mencatat update. */
function fakeDb(row: { title: string; content: string; category: string } | null) {
  const updates: Record<string, unknown>[] = [];
  const db = {
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: row ? { id: "x", ...row } : null, error: row ? null : { message: "nf" } }) }) }),
      update: (payload: Record<string, unknown>) => {
        updates.push(payload);
        return { eq: async () => ({ error: null }) };
      },
    }),
  };
  return { db: db as never, updates };
}

beforeEach(() => {
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("AI_API_KEY", "k");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("runTriage", () => {
  it("menyimpan saran AI + menambah tanda deterministik, dan tidak mengirim data pribadi ke AI", async () => {
    const f = vi.fn().mockResolvedValue(
      okBody({ summary: "Jalan berlubang di depan masjid", category: "infrastruktur", urgency: "sedang", flags: [] }),
    );
    vi.stubGlobal("fetch", f);
    const { db, updates } = fakeDb({
      title: "Jalan rusak",
      content: "Hubungi saya di 081234567890 atau budi@mail.com. Dasar tolol semua pengurus!",
      category: "lainnya",
    });

    const out = await runTriage(db, "x");

    expect(out.category).toBe("infrastruktur");
    expect(out.flags).toEqual(expect.arrayContaining(["data_pribadi", "kasar"]));
    expect(updates).toHaveLength(1);
    expect(updates[0]).toMatchObject({ ai_category: "infrastruktur", ai_urgency: "sedang" });
    expect(updates[0]).not.toHaveProperty("category");
    expect(updates[0]).not.toHaveProperty("status");

    const sent = JSON.parse(f.mock.calls[0][1].body).messages[1].content as string;
    expect(sent).not.toMatch(/081234567890|budi@mail\.com/);
    expect(sent).toContain("[TELEPON]");
  });

  it("gagal bersih bila aspirasi tidak ada atau AI mengembalikan sampah", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okBody({ bukan: "triage" })));
    await expect(runTriage(fakeDb(null).db, "x")).rejects.toThrow();
    const { db, updates } = fakeDb({ title: "t", content: "isi cukup panjang", category: "lainnya" });
    // skema triage toleran (semua field punya fallback) → tetap menghasilkan ringkasan kosong, tapi tidak mengubah kategori warga
    await runTriage(db, "x").catch(() => undefined);
    for (const u of updates) expect(u).not.toHaveProperty("category");
  });
});

describe("consumeAi", () => {
  const rpc = (result: { data?: unknown; error?: unknown }) => ({ rpc: async () => result }) as never;

  it("memetakan semua hasil RPC ke pesan ramah", async () => {
    expect(await consumeAi(rpc({ data: "ok" }), "ask")).toEqual({ ok: true });
    for (const code of ["disabled", "user_limit", "global_limit", "forbidden"]) {
      const r = await consumeAi(rpc({ data: code }), "ask");
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(10);
    }
    const noMig = await consumeAi(rpc({ error: { message: "function not found" } }), "ask");
    expect(noMig.ok).toBe(false);
  });

  it("menolak tanpa kunci API dan TIDAK memanggil database", async () => {
    vi.stubEnv("AI_API_KEY", "");
    const spy = vi.fn();
    const r = await consumeAi({ rpc: spy } as never, "ask");
    expect(r.ok).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  it("aiErrorMessage tidak membocorkan detail teknis", () => {
    const m = aiErrorMessage(new AiError("http", "Penyedia AI membalas 500 key=abc", 500));
    expect(m).not.toMatch(/abc|500/);
  });
});
