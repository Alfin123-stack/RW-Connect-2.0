import { describe, expect, it } from "vitest";
import { cleanHeader, escapeHtml, linkFor, renderEmail } from "../lib/email/templates";
import { signUnsubscribeToken, verifyUnsubscribeToken } from "../lib/email/token";
import { backoffMinutes } from "../lib/email/process-outbox";

const job = {
  userId: "11111111-1111-4111-8111-111111111111",
  to: "siti@example.com",
  name: "Siti Hartini",
  type: "announcement" as const,
  title: 'Kerja bakti <script>alert("x")</script>',
  message: "Bawa sapu & cangkul",
  referenceId: "22222222-2222-4222-8222-222222222222",
};
const opts = { appUrl: "https://rw.example.com/", appName: "RWConnect", unsubscribeUrl: "https://rw.example.com/unsubscribe?token=abc" };

describe("escapeHtml / cleanHeader", () => {
  it("meng-escape karakter HTML berbahaya", () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
  });
  it("menghapus CR/LF dari header agar tidak bisa menyisipkan header lain", () => {
    expect(cleanHeader("Halo\r\nBcc: korban@x.com")).toBe("Halo Bcc: korban@x.com");
  });
});

describe("renderEmail", () => {
  const mail = renderEmail(job, opts);
  it("tidak memuat tag script mentah di HTML", () => {
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
  });
  it("subjek satu baris dengan nama aplikasi", () => {
    expect(mail.subject.startsWith("[RWConnect] ")).toBe(true);
    expect(mail.subject).not.toMatch(/[\r\n]/);
  });
  it("memuat tautan berhenti berlangganan & sapaan nama depan", () => {
    expect(mail.html).toContain(opts.unsubscribeUrl);
    expect(mail.text).toContain("Halo Siti,");
    expect(mail.text).toContain(opts.unsubscribeUrl);
  });
  it("tautan CTA mengarah ke detail pengumuman tanpa garis miring ganda", () => {
    expect(mail.text).toContain("https://rw.example.com/dashboard/announcements/22222222-2222-4222-8222-222222222222");
  });
});

describe("linkFor", () => {
  it("memetakan tiap jenis notifikasi", () => {
    const base = "https://x.id";
    expect(linkFor({ type: "event", referenceId: null }, base)).toBe(`${base}/dashboard/calendar`);
    expect(linkFor({ type: "aspiration_update", referenceId: "abc" }, base)).toBe(`${base}/dashboard/aspirations/abc`);
    expect(linkFor({ type: "account", referenceId: null }, base)).toBe(`${base}/dashboard`);
    expect(linkFor({ type: "incident", referenceId: "abc" }, base)).toBe(`${base}/dashboard/kejadian`);
    expect(linkFor({ type: "account", referenceId: "abc" }, base)).toBe(`${base}/dashboard/admin/users`);
  });
});

describe("token berhenti-berlangganan", () => {
  const secret = "rahasia-uji";
  it("sah untuk userId yang sama", () => {
    expect(verifyUnsubscribeToken(signUnsubscribeToken(job.userId, secret), secret)).toBe(job.userId);
  });
  it("ditolak bila secret berbeda, token dirusak, atau kosong", () => {
    const t = signUnsubscribeToken(job.userId, secret);
    expect(verifyUnsubscribeToken(t, "lain")).toBeNull();
    expect(verifyUnsubscribeToken(t.slice(0, -2) + "xx", secret)).toBeNull();
    expect(verifyUnsubscribeToken("", secret)).toBeNull();
    expect(verifyUnsubscribeToken(undefined, secret)).toBeNull();
    expect(verifyUnsubscribeToken(t, "")).toBeNull();
  });
});

describe("backoffMinutes", () => {
  it("bertambah kuadratik", () => {
    expect([1, 2, 3, 4].map(backoffMinutes)).toEqual([5, 20, 45, 80]);
  });
});
