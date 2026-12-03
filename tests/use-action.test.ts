import { describe, expect, it, vi } from "vitest";
import { ACTION_FAILED, runAction } from "../hooks/useAction";

function deps() {
  return { toast: vi.fn(), refresh: vi.fn() };
}

describe("runAction", () => {
  it("berhasil: toast sukses, muat ulang, panggil onSuccess", async () => {
    const d = deps();
    const onSuccess = vi.fn();
    const r = await runAction(async (n: number) => ({ success: true as const, data: n * 2 }), [4], { successToast: ["Selesai", "Oke"], refresh: true, onSuccess }, d);
    expect(r).toEqual({ success: true, data: 8 });
    expect(d.toast).toHaveBeenCalledWith("success", "Selesai", "Oke");
    expect(d.refresh).toHaveBeenCalledOnce();
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it("gagal: toast galat memakai pesan server, tanpa muat ulang", async () => {
    const d = deps();
    const r = await runAction(async () => ({ success: false as const, error: "Ditolak" }), [], { errorTitle: "Gagal", refresh: true, successToast: ["x"] }, d);
    expect(r.success).toBe(false);
    expect(d.toast).toHaveBeenCalledExactlyOnceWith("error", "Gagal", "Ditolak");
    expect(d.refresh).not.toHaveBeenCalled();
  });

  it("gagal tanpa errorTitle: tidak ada toast", async () => {
    const d = deps();
    await runAction(async () => ({ success: false as const, error: "x" }), [], {}, d);
    expect(d.toast).not.toHaveBeenCalled();
  });

  it("aksi melempar error: dianggap gagal dengan pesan umum", async () => {
    const d = deps();
    const r = await runAction(async () => { throw new Error("jaringan putus"); }, [], { errorTitle: "Gagal" }, d);
    expect(r).toEqual({ success: false, error: ACTION_FAILED });
    expect(d.toast).toHaveBeenCalledWith("error", "Gagal", ACTION_FAILED);
  });
});
