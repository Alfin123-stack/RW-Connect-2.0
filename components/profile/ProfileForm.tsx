"use client";

import { useState, useTransition } from "react";
import { useToast } from "../../hooks/useToast";
import { updateUserProfile } from "../../actions/users";
import { isValidPhone, normalizeRT } from "../../utils";
import { FieldLine } from "../ui/FieldLine";
import { RtSelect } from "../ui/RtSelect";
import { Button } from "../ui/Button";
import { KartuWarga } from "../ui/KartuWarga";
import { KawungBand } from "../ui/KawungBand";
import type { User } from "../../types";

/** Profil = Kartu Warga yang bisa diedit: kartu di kiri ikut berubah saat kamu mengetik. */
export function ProfileForm({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState({
    full_name: user?.full_name ?? "",
    phone: user?.phone ?? "",
    address: user?.address ?? "",
    rt_number: normalizeRT(user?.rt_number) ?? "",
  });
  const [emailNotifications, setEmailNotifications] = useState(user?.email_notifications ?? true);
  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));
  // Warga yang sudah disetujui dan punya RT tidak bisa pindah RT sendiri; Ketua RT juga terkunci ke RT-nya
  const rtLocked = !!normalizeRT(user?.rt_number) && (user?.role === "ketua_rt" || (user?.status === "active" && user?.role === "warga"));
  const phoneError = form.phone && !isValidPhone(form.phone) ? "Format nomor HP belum benar (contoh: 08123456789)" : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      showToast("warning", "Nama wajib diisi", "");
      return;
    }
    if (phoneError) {
      showToast("warning", "Format nomor HP tidak valid", "Contoh: 08123456789");
      return;
    }
    startTransition(async () => {
      const result = await updateUserProfile({ ...form, email_notifications: emailNotifications });
      if (!result.success) {
        showToast("error", "Gagal menyimpan", result.error ?? "Terjadi kesalahan. Silakan coba lagi.");
        return;
      }
      showToast("success", "Kartu diperbarui", "Informasi profilmu berhasil disimpan.");
    });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-12">
      <div className="min-w-0">
        <KartuWarga name={form.full_name} rt={form.rt_number} address={form.address} phone={form.phone} role={user?.role} className="rotate-[-1.5deg]" />
        <p className="mt-6 max-w-[40ch] text-[15px] leading-relaxed text-slate-500">
          Nomor HP dan alamatmu hanya terlihat oleh Ketua RT dan pengurus RW. Warga lain hanya melihat nama dan RT.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
        <KawungBand height={10} />
        <div className="space-y-6 px-6 pb-8 pt-6 sm:px-9">
          <h2 className="text-[26px] text-slate-900">Data dirimu</h2>
          <div>
            <p className="text-[15px] text-slate-600">Email</p>
            <p className="flex min-h-12 flex-wrap items-center gap-x-3 border-b-[1.5px] border-slate-200 py-2 text-[18px] text-slate-500 [overflow-wrap:anywhere]">
              {user?.email}
              <span className="text-[13px]">(tidak bisa diubah)</span>
            </p>
          </div>
          <FieldLine label="Nama lengkap" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} autoComplete="name" />
          <RtSelect label="Nomor RT" allLabel="Belum diisi" value={form.rt_number} onChange={(v) => set("rt_number", v)} disabled={rtLocked} hint={rtLocked ? "RT hanya bisa diubah pengurus RW. Hubungi mereka bila kamu pindah RT." : "Dipakai untuk pengumuman dan kegiatan khusus RT-mu."} />
          <FieldLine label="Alamat rumah" value={form.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" optional />
          <FieldLine label="Nomor HP" type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" optional error={phoneError} />
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[16px] text-slate-700">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]"
            />
            <span className="min-w-0">
              Kirim notifikasi lewat email
              <span className="block text-[14px] text-slate-500 [overflow-wrap:anywhere]">Pengumuman, kegiatan, dan tanggapan aspirasi dikirim ke {user?.email}. Bisa dimatikan kapan saja.</span>
            </span>
          </label>
          <div className="pt-2">
            <Button type="submit" size="lg" disabled={isPending}>{isPending ? "Menyimpan…" : "Simpan perubahan"}</Button>
          </div>
        </div>
      </form>
    </div>
  );
}
