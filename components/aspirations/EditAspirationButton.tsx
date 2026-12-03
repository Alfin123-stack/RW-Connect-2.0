"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { useToast } from "../../hooks/useToast";
import { useFormFields } from "../../hooks/useFormFields";
import { updateOwnAspiration } from "../../actions/aspirations";
import type { Aspiration, AspirationCategory, CreateAspirationPayload } from "../../types";
import { AspirationFields } from "./AspirationFields";
import { validateAspirationDraft } from "./aspiration-draft";

/** Penulis mengubah aspirasinya. Hanya selama masih "baru" dan belum ditanggapi. */
export function EditAspirationButton({ asp }: { asp: Aspiration }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { values, errors, set, setErrors } = useFormFields<CreateAspirationPayload>(() => ({
    title: asp.title,
    content: asp.content,
    category: asp.category as AspirationCategory,
    is_anonymous: asp.is_anonymous,
    image_url: asp.image_url ?? undefined,
  }));
  const idPrefix = `edit-${asp.id}`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateAspirationDraft(values);
    if (Object.keys(found).length) return setErrors(found);

    startTransition(async () => {
      const res = await updateOwnAspiration(asp.id, { ...values, title: values.title.trim(), content: values.content.trim() });
      if (!res.success) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        showToast("error", "Perubahan belum tersimpan", res.error ?? "Periksa isian formulir.");
        return;
      }
      showToast("success", "Aspirasi diperbarui", "Perubahanmu sudah tersimpan.");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <IconButton label="Ubah aspirasi" onClick={() => setOpen(true)}>
        <Pencil className="h-[18px] w-[18px]" aria-hidden />
      </IconButton>

      <Modal open={open} onClose={() => setOpen(false)} size="lg" title="Ubah aspirasi" description="Bisa diubah selama belum ditanggapi pengurus." dismissible={!isPending}>
        <form onSubmit={submit} noValidate className="space-y-6 px-6 pb-8 sm:px-8">
          <AspirationFields values={values} errors={errors} set={set} onUploadingChange={setUploading} idPrefix={idPrefix} disabled={isPending} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" size="lg" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" size="lg" disabled={isPending || uploading}>
              {isPending ? "Menyimpan" : "Simpan perubahan"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
