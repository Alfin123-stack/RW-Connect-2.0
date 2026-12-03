"use client";

import { createContext, useContext } from "react";

const AiContext = createContext(false);

/** Menandakan fitur AI tersedia (kunci API terisi & sakelar admin menyala). */
export function AiProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  return <AiContext.Provider value={enabled}>{children}</AiContext.Provider>;
}

export function useAiEnabled(): boolean {
  return useContext(AiContext);
}
