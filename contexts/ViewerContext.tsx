"use client";

import { createContext, useContext } from "react";

export interface Viewer {
  role: string | null;
  /** RT pemakai, format "03" */
  rt: string | null;
  /** Jabatan pengurus (ketua, sekretaris, bendahara), bila ada */
  jabatan?: string | null;
}

const ViewerContext = createContext<Viewer>({ role: null, rt: null, jabatan: null });

/** Peran dan RT pemakai yang sedang login, untuk formulir yang membatasi pilihan (mis. Ketua RT hanya untuk RT-nya). */
export function ViewerProvider({ viewer, children }: { viewer: Viewer; children: React.ReactNode }) {
  return <ViewerContext.Provider value={viewer}>{children}</ViewerContext.Provider>;
}

export function useViewer(): Viewer {
  return useContext(ViewerContext);
}
