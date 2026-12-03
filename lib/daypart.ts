export type Daypart = "pagi" | "siang" | "sore" | "malam";

/** Pagi 04–10, siang 10–15, sore 15–18, malam selebihnya (jam lokal perangkat). */
export function daypartOf(date: Date = new Date()): Daypart {
  const h = date.getHours();
  if (h >= 4 && h < 10) return "pagi";
  if (h >= 10 && h < 15) return "siang";
  if (h >= 15 && h < 18) return "sore";
  return "malam";
}

export const greetingOf = (d: Daypart) => `Selamat ${d}`;
