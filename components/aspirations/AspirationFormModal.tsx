"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Send } from "lucide-react";

import { useToast } from "../../hooks/useToast";
import { useFormFields } from "../../hooks/useFormFields";
import { useAspirations } from "../../contexts/AspirationContext";
import { createAspiration } from "../../actions/aspirations";
import { precheckAspiration, type PrecheckResult } from "../../actions/ai";
import type { Aspiration, CreateAspirationPayload } from "../../types";

import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { DialogBody, DialogFooter, DialogHeader } from "../ui/DialogParts";
import { AspirationFields } from "./AspirationFields";
import { PrecheckPanel } from "./PrecheckPanel";
import { EMPTY_ASPIRATION, validateAspirationDraft } from "./aspiration-draft";

/** Tombol "Kirim aspirasi" beserta formulirnya. Aspirasi muncul di daftar sebelum server selesai (optimistic). */
export function AspirationFormModal() {
  const router = useRouter();
  const { showToast } = useToast();
  const { optimisticAdd, startAddTransition } = useAspirations();
  const titleId = useId();
  const formId = useId();

  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [check, setCheck] = useState<PrecheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const { values, errors, set, setErrors, reset } = useFormFields<CreateAspirationPayload>(EMPTY_ASPIRATION);

  function close() {
    setOpen(false);
    reset();
    setCheck(null);
  }

  // Mengubah judul atau isi membatalkan hasil pemeriksaan, supaya diperiksa ulang.
  const setField: typeof set = (key, value) => {
    if (key === "title" || key === "content") setCheck(null);
    set(key, value);
  };

  function send() {
    const tempId = `temp-${Date.now()}`;
    const snapshot = { ...values };
    close();

    startAddTransition(async () => {
      const now = new Date().toISOString();
      const temp: Aspiration = {
        id: tempId,
        title: snapshot.title,
        content: snapshot.content,
        category: snapshot.category,
        status: "baru",
        author_id: "",
        author: undefined,
        is_anonymous: snapshot.is_anonymous,
        image_url: snapshot.image_url,
        admin_response: undefined,
        admin_response_at: undefined,
        upvote_count: 0,
        created_at: now,
        updated_at: now,
      };
      optimisticAdd(temp);

      const result = await createAspiration(snapshot);
      if (!result.success) {
        showToast("error", "Aspirasi belum terkirim", result.error ?? "Coba kirim lagi.");
        return;
      }
      router.refresh();
      showToast("success", "Aspirasi terkirim", "Pengurus RW akan membacanya.");
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = validateAspirationDraft(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    if (checking) return;

    // Pemeriksaan sebelum kirim (data pribadi, bahasa kasar, aspirasi serupa).
    // Hanya peringatan: "Tetap kirim" selalu meneruskan pengiriman.
    if (!check) {
      setChecking(true);
      try {
        const res = await precheckAspiration({ title: values.title, content: values.content });
        if (res.success && (res.data.flags.length > 0 || res.data.similar.length > 0)) {
          setCheck(res.data);
          setChecking(false);
          return;
        }
      } catch {
        // Pemeriksaan gagal: lanjut kirim.
      }
      setChecking(false);
    }
    send();
  }

  return (
    <>
      <Button type="button" size="md" className="w-full sm:w-auto" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 shrink-0" aria-hidden />
        Kirim aspirasi
      </Button>

      <Dialog open={open} onClose={close} placement="sheet" size="lg" labelledBy={titleId}>
        <DialogHeader title="Kirim aspirasi" titleId={titleId} description="Sampaikan keluhan atau usulan kepada Ketua RT dan pengurus RW." onClose={close} />
        <DialogBody>
          <form id={formId} onSubmit={submit} noValidate className="space-y-6">
            <AspirationFields values={values} errors={errors} set={setField} onUploadingChange={setUploading} idPrefix={formId} />
            {check && <PrecheckPanel check={check} />}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" size="md" onClick={close}>
            Batal
          </Button>
          <Button type="submit" form={formId} size="md" disabled={uploading || checking}>
            {checking ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : <Send className="h-4 w-4 shrink-0" aria-hidden />}
            {checking ? "Memeriksa" : check ? "Tetap kirim" : "Kirim aspirasi"}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
