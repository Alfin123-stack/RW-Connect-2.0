"use client";

import { useSyncExternalStore } from "react";
import { daypartOf, type Daypart } from "../lib/daypart";

function subscribe(cb: () => void) {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
}

/** Waktu hari menurut jam perangkat. Di server selalu "pagi", lalu menyesuaikan saat hidrasi. */
export function useDaypart(): Daypart {
  return useSyncExternalStore<Daypart>(subscribe, () => daypartOf(), () => "pagi");
}
