"use client";

import { useCallback, useState } from "react";

export type FieldErrors = Record<string, string | undefined>;

/**
 * Isian formulir plus galat per isian. `set` mengubah satu isian dan sekaligus
 * menghapus galat isian itu (galat baru muncul lagi saat dikirim).
 */
export function useFormFields<T extends object>(initial: T | (() => T)) {
  const [start] = useState<T>(() => (typeof initial === "function" ? (initial as () => T)() : initial));
  const [values, setValues] = useState<T>(start);
  const [errors, setErrors] = useState<FieldErrors>({});

  const set = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key as string] ? { ...prev, [key as string]: undefined } : prev));
  }, []);

  /** Kembalikan ke nilai awal (atau nilai baru bila diberikan) dan kosongkan galat. */
  const reset = useCallback((next?: T) => {
    setValues(next ?? start);
    setErrors({});
  }, [start]);

  return { values, errors, set, setErrors, reset };
}
