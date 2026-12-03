"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { unsubscribeAction } from "../../actions/unsubscribe";
import { Button } from "../ui/Button";

export function UnsubscribeForm({ token }: { token: string }) {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  if (state === "done") {
    return (
      <div className="swap">
        <h1 className="text-[30px] leading-tight text-slate-900">Sudah berhenti.</h1>
        <p className="mt-3 text-[17px] text-slate-600">
          Kamu tidak akan menerima email notifikasi lagi. Notifikasi tetap tampil di dalam aplikasi, dan kamu bisa
          mengaktifkan email kembali kapan saja dari halaman Profil.
        </p>
        <Link href="/login" className="mt-6 inline-block text-[16px] text-slate-900 underline decoration-accent decoration-2 underline-offset-4">
          Masuk ke RWConnect
        </Link>
      </div>
    );
  }

  return (
    <form
      action={(fd) =>
        startTransition(async () => {
          const res = await unsubscribeAction(fd);
          if (res.success) setState("done");
          else {
            setState("error");
            setMessage(res.error ?? "Terjadi kesalahan.");
          }
        })
      }>
      <input type="hidden" name="token" value={token} />
      <h1 className="text-[30px] leading-tight text-slate-900">Berhenti menerima email?</h1>
      <p className="mt-3 text-[17px] text-slate-600">
        Kami berhenti mengirim notifikasi lewat email. Pengumuman dan kegiatan tetap bisa kamu lihat di aplikasi.
      </p>
      {state === "error" && (
        <p role="alert" className="mt-4 text-[15px] text-red-700">
          {message}
        </p>
      )}
      <Button type="submit" size="lg" className="mt-6" disabled={isPending}>
        {isPending ? "Memproses…" : "Ya, berhenti kirim email"}
      </Button>
    </form>
  );
}
