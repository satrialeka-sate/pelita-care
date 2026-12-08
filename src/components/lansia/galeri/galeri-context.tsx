"use client";

import { createContext, use } from "react";
import type { GaleriFoto } from "@/lib/data/foto";
import type { FotoActions } from "@/lib/foto-upload";

/** Server Actions of the gallery; injected so this stays testable. */
export type GaleriActions = FotoActions & {
  hapus: (fotoId: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  utama: (fotoId: string) => Promise<string | null>;
};

export const GALERI_MAX = 9;

export type GaleriContext = {
  lansiaId: string;
  nama: string;
  prioritas: string | null;
  bolehFoto: boolean;
  today: string;
  /** Signed URL of the profile photo (#122), apart from the gallery. */
  fotoProfil: string | null;
  actions: GaleriActions;
  fotos: GaleriFoto[];
  /** Signed main-photo URLs by photo id, filled in as the viewer needs them. */
  utama: ReadonlyMap<string, string>;
  muatUtama: (foto: GaleriFoto) => void;
  buka: (index: number) => void;
  tambah: () => void;
  terhapus: (fotoId: string) => void;
};

export const Ctx = createContext<GaleriContext | null>(null);
export const useGaleri = () => use(Ctx)!;
