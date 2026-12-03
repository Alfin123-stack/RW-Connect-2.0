import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Gabungkan class Tailwind dan buang yang bentrok. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
