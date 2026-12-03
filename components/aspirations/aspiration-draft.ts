import type { CreateAspirationPayload } from "../../types";
import type { FieldErrors } from "../../hooks/useFormFields";

export const TITLE_MAX = 100;
const CONTENT_MIN = 10;
export const CONTENT_MAX = 2000;

export const EMPTY_ASPIRATION: CreateAspirationPayload = {
  title: "",
  content: "",
  category: "lainnya",
  is_anonymous: false,
  image_url: undefined,
};

/** Pemeriksaan cepat di browser. Pemeriksaan sebenarnya tetap di server (zod). */
export function validateAspirationDraft(draft: CreateAspirationPayload): FieldErrors {
  const errors: FieldErrors = {};
  const title = draft.title.trim();
  const content = draft.content.trim();

  if (!title) errors.title = "Judul wajib diisi";
  else if (title.length > TITLE_MAX) errors.title = `Judul maksimal ${TITLE_MAX} karakter`;

  if (!content) errors.content = "Isi aspirasi wajib diisi";
  else if (content.length < CONTENT_MIN) errors.content = `Isi aspirasi minimal ${CONTENT_MIN} karakter`;
  else if (content.length > CONTENT_MAX) errors.content = `Isi aspirasi maksimal ${CONTENT_MAX} karakter`;

  return errors;
}
