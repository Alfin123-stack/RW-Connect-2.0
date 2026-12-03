"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { useToast } from "../../hooks/useToast";
import { useFormFields } from "../../hooks/useFormFields";
import { createAnnouncement, updateAnnouncement } from "../../actions/announcements";
import { useAiEnabled } from "../../contexts/AiContext";
import { useAnnouncementsOptional } from "../../contexts/AnnouncementContext";
import { ANNOUNCEMENT_CATEGORIES, ANNOUNCEMENT_PRIORITIES } from "../../constants";
import type { Announcement, CreateAnnouncementPayload } from "../../types";
import { Button } from "../ui/Button";
import { ChoicePills } from "../ui/ChoicePills";
import { CheckboxField } from "../ui/CheckboxField";
import { Dialog } from "../ui/Dialog";
import { DialogBody, DialogFooter, DialogHeader } from "../ui/DialogParts";
import { FieldError } from "../ui/FieldError";
import { FieldLine } from "../ui/FieldLine";
import { IconButton } from "../ui/IconButton";
import { ImagePicker } from "../ui/ImagePicker";
import { RtSelect } from "../ui/RtSelect";
import { TextAreaField } from "../ui/TextAreaField";
import { AiDraftPanel } from "./AiDraftPanel";

const TITLE_MAX = 150;
const CONTENT_MIN = 10;
const CONTENT_MAX = 5000;

const EMPTY_FORM: CreateAnnouncementPayload = {
  title: "",
  content: "",
  category: "umum",
  priority: "rendah",
  is_pinned: false,
  image_url: undefined,
  target_rt: null,
};

function formFrom(a?: Announcement): CreateAnnouncementPayload {
  if (!a) return EMPTY_FORM;
  return {
    title: a.title,
    content: a.content,
    category: a.category,
    priority: a.priority,
    is_pinned: a.is_pinned,
    image_url: a.image_url ?? undefined,
    target_rt: a.target_rt ?? null,
  };
}

function validate(form: CreateAnnouncementPayload): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = form.title.trim();
  const content = form.content.trim();
  if (!title) errors.title = "Judul wajib diisi";
  else if (title.length > TITLE_MAX) errors.title = `Maksimal ${TITLE_MAX} karakter`;
  if (!content) errors.content = "Isi pengumuman wajib diisi";
  else if (content.length < CONTENT_MIN) errors.content = `Minimal ${CONTENT_MIN} karakter`;
  else if (content.length > CONTENT_MAX) errors.content = `Maksimal ${CONTENT_MAX} karakter`;
  return errors;
}

interface CreateAnnouncementButtonProps {
  /** Bila diisi → mode ubah (tombol berbentuk ikon pensil). */
  announcement?: Announcement;
}

export function CreateAnnouncementButton({ announcement }: CreateAnnouncementButtonProps = {}) {
  const { showToast } = useToast();
  const router = useRouter();
  const ctx = useAnnouncementsOptional();
  const aiEnabled = useAiEnabled();
  const [isEditPending, startEdit] = useTransition();
  const editing = !!announcement;
  const titleId = useId();
  const formId = useId();

  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { values, errors, set, setErrors, reset } = useFormFields<CreateAnnouncementPayload>(() => formFrom(announcement));

  function close() {
    setOpen(false);
    reset();
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    const snapshot = { ...values };

    if (editing && announcement) {
      startEdit(async () => {
        const res = await updateAnnouncement(announcement.id, snapshot);
        if (!res.success) {
          if (res.fieldErrors) setErrors(res.fieldErrors);
          showToast("error", "Perubahan belum tersimpan", res.error ?? "Periksa isian formulir.");
          return;
        }
        showToast("success", "Pengumuman diperbarui", "Perubahan sudah tersimpan.");
        setOpen(false);
        router.refresh();
      });
      return;
    }

    if (!ctx) return;
    const { optimisticAdd, startTransition } = ctx;
    close();

    startTransition(async () => {
      const now = new Date().toISOString();
      optimisticAdd({
        id: `temp-${Date.now()}`,
        title: snapshot.title,
        content: snapshot.content,
        category: snapshot.category,
        priority: snapshot.priority,
        is_pinned: snapshot.is_pinned ?? false,
        is_published: true,
        author_id: "",
        author: undefined,
        image_url: snapshot.image_url ?? undefined,
        target_rt: snapshot.target_rt ?? null,
        published_at: now,
        expires_at: undefined,
        view_count: 0,
        created_at: now,
        updated_at: now,
      });

      const result = await createAnnouncement(snapshot);
      if (!result.success) {
        showToast("error", "Pengumuman belum terbit", result.error ?? "Coba lagi.");
        return;
      }
      showToast("success", "Pengumuman terbit", "Warga bisa melihatnya sekarang.");
    });
  };

  return (
    <>
      {editing ? (
        <IconButton label="Ubah pengumuman" onClick={() => setOpen(true)}>
          <Pencil className="h-[18px] w-[18px]" aria-hidden />
        </IconButton>
      ) : (
        <Button type="button" size="md" className="w-full sm:w-auto" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 shrink-0" aria-hidden />
          Buat pengumuman
        </Button>
      )}

      <Dialog open={open} onClose={close} placement="sheet" size="lg" labelledBy={titleId} dismissible={!isEditPending}>
        <DialogHeader
          title={editing ? "Ubah pengumuman" : "Buat pengumuman"}
          titleId={titleId}
          description={editing ? "Perubahan langsung tampil. Warga tidak diberi tahu lagi." : "Langsung tampil untuk seluruh warga. Pemberitahuan dikirim ke yang dituju."}
          onClose={close}
        />
        <DialogBody>
          <form id={formId} onSubmit={submit} noValidate className="space-y-6">
            {aiEnabled && !editing && (
              <AiDraftPanel
                idPrefix={formId}
                hasText={!!(values.title.trim() || values.content.trim())}
                onDraft={(d) => {
                  set("title", d.title);
                  set("content", d.content);
                  set("category", d.category as CreateAnnouncementPayload["category"]);
                  set("priority", d.priority as CreateAnnouncementPayload["priority"]);
                }}
              />
            )}

            <FieldLine
              id={`${formId}-title`}
              label="Judul"
              value={values.title}
              onChange={(e) => set("title", e.target.value)}
              maxLength={TITLE_MAX}
              counter
              error={errors.title}
              placeholder="Mis.: Jadwal kerja bakti RT 04"
              autoFocus
            />

            <ChoicePills
              legend="Kategori"
              options={ANNOUNCEMENT_CATEGORIES}
              value={values.category}
              onChange={(v) => set("category", v as CreateAnnouncementPayload["category"])}
            />

            <ChoicePills
              legend="Prioritas"
              options={ANNOUNCEMENT_PRIORITIES}
              value={values.priority}
              onChange={(v) => set("priority", v as CreateAnnouncementPayload["priority"])}
            />

            <TextAreaField
              id={`${formId}-content`}
              label="Isi pengumuman"
              value={values.content}
              onChange={(e) => set("content", e.target.value)}
              rows={6}
              maxLength={CONTENT_MAX}
              counter
              error={errors.content}
              placeholder="Tulis detailnya: kapan, di mana, siapa yang perlu hadir"
            />

            <RtSelect
          scopeToViewer
              label="Tujuan pemberitahuan"
              value={values.target_rt ?? ""}
              onChange={(v) => set("target_rt", v || null)}
              hint="Semua warga tetap bisa membaca. Pemberitahuan dan email hanya dikirim ke RT yang dipilih."
            />

            <div>
              <ImagePicker
                bucket="pengumuman"
                value={values.image_url}
                onChange={(url) => set("image_url", url ?? undefined)}
                onBusyChange={setUploading}
              />
              <FieldError message={errors.image_url} />
            </div>

            <CheckboxField
              label="Sematkan di bagian atas"
              description="Pengumuman ini tampil paling atas di daftar."
              checked={!!values.is_pinned}
              onChange={(v) => set("is_pinned", v)}
            />
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" size="md" onClick={close} disabled={isEditPending}>
            Batal
          </Button>
          <Button type="submit" form={formId} size="md" disabled={uploading || isEditPending}>
            {isEditPending ? "Menyimpan" : editing ? "Simpan perubahan" : "Terbitkan"}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
