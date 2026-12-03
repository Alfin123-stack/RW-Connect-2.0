import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";

vi.mock("../components/ui/ToastProvider", () => ({ useToastContext: () => ({ showToast: () => undefined }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined, push: () => undefined }) }));
vi.mock("../actions/ai", () => ({
  analyzeAspiration: async () => ({ success: false, error: "x" }),
  applyAiCategory: async () => ({ success: false, error: "x" }),
  getSimilarAspirations: async () => ({ success: true, data: [] }),
  askAssistant: async () => ({ success: false, error: "x" }),
  summarizeReport: async () => ({ success: false, error: "x" }),
  setAiEnabled: async () => ({ success: true, data: { enabled: true } }),
  draftAspirationResponse: async () => ({ success: false, error: "x" }),
}));

import { AiProvider } from "../contexts/AiContext";
import { AspirationAiPanel } from "../components/aspirations/AspirationAiPanel";
import { AskAssistant } from "../components/ai/AskAssistant";
import { AiSummaryCard } from "../components/reports/AiSummaryCard";
import { AiSettingsCard } from "../components/admin/AiSettingsCard";

const asp = {
  id: "a1",
  category: "lainnya",
  ai_summary: "Jalan berlubang di depan masjid",
  ai_category: "infrastruktur",
  ai_urgency: "tinggi",
  ai_flags: ["kasar", "data_pribadi"],
};

describe("smoke render komponen AI (SSR)", () => {
  it("panel pengurus: menampilkan saran, urgensi, tanda, dan tombol terapkan kategori", () => {
    const html = renderToString(
      <AiProvider enabled>
        <AspirationAiPanel asp={asp} />
      </AiProvider>,
    );
    expect(html).toContain("Saran AI");
    expect(html).toContain("Jalan berlubang di depan masjid");
    expect(html).toContain("Urgensi tinggi");
    expect(html).toContain("Bahasa kasar");
    expect(html).toContain("Memuat data pribadi");
    expect(html).toContain("Pakai kategori");
    expect(html).toContain("Analisis ulang");
    expect(html).toContain("Cek aspirasi mirip");
  });

  it("panel: tidak muncul bila AI mati dan belum ada data; tetap menampilkan hasil lama bila ada", () => {
    const empty = renderToString(
      <AiProvider enabled={false}>
        <AspirationAiPanel asp={{ id: "a2", category: "lainnya" }} />
      </AiProvider>,
    );
    expect(empty).toBe("");
    const old = renderToString(
      <AiProvider enabled={false}>
        <AspirationAiPanel asp={asp} />
      </AiProvider>,
    );
    expect(old).toContain("Jalan berlubang");
    expect(old).not.toContain("Analisis ulang");
  });

  it("tidak menawarkan 'pakai kategori' bila saran sama dengan kategori sekarang", () => {
    const html = renderToString(
      <AiProvider enabled>
        <AspirationAiPanel asp={{ ...asp, category: "infrastruktur" }} />
      </AiProvider>,
    );
    expect(html).not.toContain("Pakai kategori");
  });

  it("Tanya Asisten, ringkasan statistik, dan kartu admin dirender", () => {
    expect(renderToString(<AskAssistant />)).toContain("Mau tanya apa?");
    expect(renderToString(<AiSummaryCard days={30} />)).toContain("Buat ringkasan");
    const admin = renderToString(
      <AiSettingsCard
        settings={{ isAdmin: true, configured: true, enabled: true, provider: "groq", model: "m", usageToday: 3, globalLimit: 300 }}
      />,
    );
    expect(admin).toContain("Dipakai 3 kali hari ini, dari jatah 300 kali");
    const off = renderToString(
      <AiSettingsCard
        settings={{ isAdmin: true, configured: false, enabled: true, provider: "groq", model: "", usageToday: 0, globalLimit: 300 }}
      />,
    );
    expect(off).toContain("AI belum dipasang");
  });
});
