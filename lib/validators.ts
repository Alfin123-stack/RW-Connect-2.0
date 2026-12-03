const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True bila nilainya berupa UUID utuh. Dipakai sebelum id dari klien masuk ke query. */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
