"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Mail } from "lucide-react";
import { createClient } from "../../lib/supabase/client";
import { useToast } from "../../hooks/useToast";
import { isValidEmail, isValidPhone } from "../../utils";
import { cn } from "../../utils";
import { FieldLine } from "../ui/FieldLine";
import { RtSelect } from "../ui/RtSelect";
import { Button } from "../ui/Button";
import { KartuWarga } from "../ui/KartuWarga";
import { PasswordLine } from "./PasswordLine";
import { AuthShell } from "./AuthShell";

const STEPS = ["Kenalan dulu", "Alamatmu", "Cek kartu"] as const;

interface FormState {
  full_name: string;
  email: string;
  password: string;
  rt_number: string;
  address: string;
  phone: string;
}
type Errors = Partial<Record<keyof FormState, string>>;

const INITIAL: FormState = { full_name: "", email: "", password: "", rt_number: "", address: "", phone: "" };

function validate1(f: FormState): Errors {
  const e: Errors = {};
  if (!f.full_name.trim()) e.full_name = "Nama lengkap wajib diisi";
  else if (f.full_name.trim().length < 3) e.full_name = "Nama minimal 3 karakter";
  if (!f.email.trim()) e.email = "Email wajib diisi";
  else if (!isValidEmail(f.email)) e.email = "Format email belum benar";
  if (!f.password) e.password = "Password wajib diisi";
  else if (f.password.length < 8) e.password = "Password minimal 8 karakter";
  return e;
}
function validate2(f: FormState): Errors {
  const e: Errors = {};
  if (!f.rt_number) e.rt_number = "Pilih RT-mu supaya Ketua RT bisa menyetujui pendaftaranmu";
  if (f.phone && !isValidPhone(f.phone)) e.phone = "Format nomor HP belum benar (contoh: 08123456789)";
  return e;
}

/** Daftar = mengisi Kartu Warga. Kartu di sisi kiri terisi langsung saat kamu mengetik. */
export function RegisterScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Errors>({});
  const [agreed, setAgreed] = useState(false);
  const [emailOptIn, setEmailOptIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<null | { signedIn: boolean }>(null);

  const set = (k: keyof FormState, v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const next = () => {
    const errs = step === 1 ? validate1(form) : step === 2 ? validate2(form) : {};
    if (Object.keys(errs).length) return setErrors(errs);
    setErrors({});
    setStep((s) => s + 1);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) return next();
    if (!agreed) {
      showToast("warning", "Persetujuan belum dicentang", "Centang kotak persetujuan untuk lanjut.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.full_name.trim(),
            phone: form.phone || null,
            address: form.address.trim() || null,
            rt_number: form.rt_number || null,
            email_notifications: emailOptIn,
          },
        },
      });
      if (error) {
        const dup = error.message.includes("already registered");
        showToast(
          "error",
          dup ? "Email sudah terdaftar" : "Pendaftaran belum berhasil",
          dup ? "Pakai email lain atau masuk dengan akun yang ada." : error.message,
        );
        return;
      }
      // Profil dibuat otomatis oleh trigger database (handle_new_user).
      setDone({ signedIn: !!data.session });
    } catch {
      showToast("error", "Pendaftaran belum terkirim", "Sambungan terputus. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const card = (
    <KartuWarga
      name={form.full_name}
      rt={form.rt_number}
      address={form.address}
      phone={step >= 2 ? form.phone : undefined}
      stamped={!!done || step === 3}
      className="rotate-[-2deg]"
    />
  );

  return (
    <AuthShell showGate={false} aside={card}>
      {done ? (
        <div className="swap">
          <p className="text-[13px] uppercase tracking-[0.14em] text-accent">Menunggu persetujuan</p>
          <h1 className="mt-2 text-[34px] leading-[1.15] text-slate-900 sm:text-[40px]">
            Kartumu sudah dibuat.
          </h1>
          <p className="mt-3 text-[17px] text-slate-600">
            Pengurus RW akan memeriksa pendaftaranmu. Kamu akan diberi tahu lewat notifikasi dan email begitu akunmu disetujui.
          </p>
          {done.signedIn ? (
            <>
              <p className="mt-3 text-[17px] text-slate-600">
                Terima kasih, {form.full_name.split(" ")[0]}. Kamu bisa menutup halaman ini atau melihat status pendaftaranmu.
              </p>
              <Button size="lg" className="mt-8 w-full" onClick={() => { router.push("/dashboard"); router.refresh(); }}>
                Lihat status pendaftaran
              </Button>
            </>
          ) : (
            <>
              <p className="mt-3 flex items-start gap-2 text-[17px] text-slate-600">
                <Mail className="mt-1 h-5 w-5 shrink-0 text-slate-500" aria-hidden />
                Kami mengirim tautan konfirmasi ke <b className="font-medium text-slate-900">{form.email}</b>. Buka emailmu untuk konfirmasi, lalu masuk untuk melihat status pendaftaran.
              </p>
              <Link href="/login" className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-full bg-slate-900 text-[18px] text-ink-fg hover:opacity-90">
                Ke halaman masuk
              </Link>
            </>
          )}
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <ol className="mb-8 flex gap-5 border-b border-slate-200 text-[15px]" aria-label="Langkah pendaftaran">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const on = n === step;
              const past = n < step;
              return (
                <li key={label} className={cn("relative -mb-px pb-3", on ? "text-slate-900" : "text-slate-500")} aria-current={on ? "step" : undefined}>
                  {past && <Check className="mr-1 inline h-3.5 w-3.5 text-accent" aria-hidden />}
                  {label}
                  {on && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-slate-900" />}
                </li>
              );
            })}
          </ol>

          <div key={step} className="swap space-y-6">
            {step === 1 && (
              <>
                <FieldLine label="Nama lengkap" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} autoComplete="name" error={errors.full_name} placeholder="Seperti di KTP" />
                <FieldLine label="Email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" inputMode="email" error={errors.email} placeholder="nama@email.com" />
                <PasswordLine
                  label="Password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  autoComplete="new-password"
                  error={errors.password}
                  hint="Minimal 8 karakter. Tips: pakai tiga kata yang mudah kamu ingat."
                />
              </>
            )}
            {step === 2 && (
              <>
                <RtSelect label="Nomor RT" allLabel="Pilih RT" value={form.rt_number} onChange={(v) => set("rt_number", v)} hint={errors.rt_number ?? "Ketua RT-mu memakai ini untuk memastikan kamu warga di sini."} />
                <FieldLine label="Alamat rumah" value={form.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" optional placeholder="Jl. Melati No. 12" />
                <FieldLine label="Nomor HP" type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" inputMode="tel" optional error={errors.phone} placeholder="08123456789" hint="Hanya dilihat Ketua RT dan pengurus RW." />
              </>
            )}
            {step === 3 && (
              <>
                <p className="text-[17px] text-slate-600">Cek kartumu. Kalau sudah benar, terbitkan.</p>
                <dl className="divide-y divide-slate-200 border-y border-slate-200 text-[16px]">
                  {[
                    ["Nama", form.full_name, 1],
                    ["Email", form.email, 1],
                    ["RT", form.rt_number ? `RT ${form.rt_number}` : "—", 2],
                    ["Alamat", form.address || "—", 2],
                    ["Nomor HP", form.phone || "—", 2],
                  ].map(([k, v, s]) => (
                    <div key={k as string} className="flex items-center gap-3 py-3">
                      <dt className="w-24 shrink-0 text-slate-500">{k}</dt>
                      <dd className="min-w-0 flex-1 truncate text-slate-900">{v}</dd>
                      <button type="button" onClick={() => setStep(s as number)} className="text-[14px] text-slate-600 underline underline-offset-4 hover:text-slate-900">
                        Ubah
                      </button>
                    </div>
                  ))}
                </dl>
                <label className="flex cursor-pointer items-start gap-3 text-[16px] text-slate-700">
                  <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-5 w-5 accent-[var(--accent)]" />
                  Data ini boleh dipakai Ketua RT dan pengurus RW untuk keperluan lingkungan. Nomor HP dan alamatku hanya terlihat oleh pengurus.
                </label>
                <label className="flex cursor-pointer items-start gap-3 text-[16px] text-slate-700">
                  <input type="checkbox" checked={emailOptIn} onChange={(e) => setEmailOptIn(e.target.checked)} className="mt-1 h-5 w-5 accent-[var(--accent)]" />
                  Kirim pengumuman dan kabar kegiatan ke emailku. Bisa dimatikan kapan saja.
                </label>
                <p className="text-[15px] text-slate-500">Setelah mendaftar, Ketua RT atau pengurus RW akan memeriksa pendaftaranmu sebelum akunmu aktif.</p>
              </>
            )}
          </div>

          <div className="mt-9 flex items-center gap-3">
            {step > 1 && (
              <Button type="button" variant="ghost" size="lg" onClick={() => { setErrors({}); setStep((s) => s - 1); }}>
                Kembali
              </Button>
            )}
            <Button type="submit" size="lg" className="flex-1" disabled={loading}>
              {step < 3 ? "Lanjut" : loading ? "Menerbitkan…" : "Terbitkan Kartu Warga"}
            </Button>
          </div>

          <p className="mt-8 text-[16px] text-slate-600">
            Sudah punya kartu?{" "}
            <Link href="/login" className="text-slate-900 underline decoration-accent decoration-2 underline-offset-4 hover:decoration-slate-900">
              Masuk
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
