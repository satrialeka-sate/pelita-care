"use server";

import {
  getFotoUtama,
  hapusFoto,
  hapusFotoProfil,
  mintaUploadFoto,
  mintaUploadFotoProfil,
  simpanFoto,
  simpanFotoProfil,
} from "@/lib/data/foto";
import { simpanLansia, type SimpanResult } from "@/lib/data/simpan-lansia";
import { todayJakarta } from "@/lib/format";
import { getDb } from "@/lib/supabase/server";

// Every argument comes from the browser and is untrusted: the data layer
// validates ids, paths, types and dates before touching the database.

/**
 * Server Action for the 8-step form (PRD 5.5). The draft is validated again
 * on the server inside simpanLansia. Add: no id. Edit: the lansia id.
 */
export async function simpanLansiaAction(draft: unknown, id?: string): Promise<SimpanResult> {
  return simpanLansia(getDb(), draft, { id, today: todayJakarta() });
}

/** One-time signed upload URL for a photo of this lansia (#57). */
export async function mintaUploadFotoAction(id: string) {
  return mintaUploadFoto(getDb(), String(id));
}

/** Records a photo uploaded through mintaUploadFotoAction. */
export async function simpanFotoAction(id: string, path: string, tanggal: string) {
  return simpanFoto(getDb(), String(id), String(path), String(tanggal), todayJakarta());
}

/** Deletes one gallery photo and its files (Revisi 1 §6.1 no. 8). */
export async function hapusFotoAction(fotoId: string) {
  return hapusFoto(getDb(), String(fotoId));
}

/** Signed URL of a gallery photo's main file, for the photo viewer (Revisi 1 §6.4). */
export async function fotoUtamaAction(fotoId: string) {
  return getFotoUtama(getDb(), String(fotoId));
}

/** One-time signed upload URL for the lansia's profile photo (#122). */
export async function mintaUploadFotoProfilAction(id: string) {
  return mintaUploadFotoProfil(getDb(), String(id));
}

/** Makes a photo uploaded through mintaUploadFotoProfilAction the profile photo. */
export async function simpanFotoProfilAction(id: string, path: string, tanggal: string) {
  return simpanFotoProfil(getDb(), String(id), String(path), String(tanggal), todayJakarta());
}

/** Removes the profile photo and its files (#122). */
export async function hapusFotoProfilAction(id: string) {
  return hapusFotoProfil(getDb(), String(id));
}
