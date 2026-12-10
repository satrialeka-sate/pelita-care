"use client";

import { Activity, Camera, ClipboardCheck, Gift, Heart, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LansiaAvatar } from "@/components/lansia/lansia-avatar";
import { ChipGroup, MultiChipGroup, OptionGroup } from "@/components/lansia/form/choice-groups";
import { FormCard } from "@/components/lansia/form/form-card";
import { FotoField } from "@/components/lansia/form/foto-field";
import { PeringatanPenuh } from "@/components/lansia/galeri/tambah-foto";
import { ActionBar } from "@/components/ui/action-bar";
import { BackLink } from "@/components/ui/back-link";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { Button, buttonClasses } from "@/components/ui/button";
import { CheckboxCard } from "@/components/ui/checkbox-card";
import { TextareaInput, TextInput } from "@/components/ui/input";
import type { LaporanData, SimpanLaporanResult } from "@/lib/data/laporan";
import { formatJam, formatTanggal } from "@/lib/format";
import type { FotoBaru } from "@/lib/foto-olah";
import { uploadFoto, type FotoActions } from "@/lib/foto-upload";
import { jadwalHref, tanggalLengkap } from "@/lib/jadwal-query";
import { emptyLaporan, laporanSchema, type LaporanDraft } from "@/lib/laporan-schema";
import {
  KEBUTUHAN_BARU,
  KEGIATAN_KUNJUNGAN,
  KEHADIRAN,
  KONDISI_KUNJUNGAN,
  REKOMENDASI_PRIORITAS,
} from "@/lib/options";
import { firstErrors } from "@/lib/schema-utils";

export type LaporanFormProps = {
  laporan: LaporanData;
  action: (id: string, draft: LaporanDraft, kirim: boolean) => Promise<SimpanLaporanResult>;
  fotoActions: FotoActions;
};

const SAVE_FAILED = "Laporan belum tersimpan. Periksa koneksi lalu coba lagi.";
const FOTO_FAILED = "Foto gagal diunggah.";

function KunjunganRingkas({ laporan }: { laporan: LaporanData }) {
  return (
    <div data-testid="kunjungan-ringkas" className="flex items-center gap-4 rounded-3xl bg-surface p-4 shadow-sm">
      <LansiaAvatar
        nama={laporan.lansia.nama_lengkap}
        prioritas={laporan.lansia.prioritas}
        fotoUrl={laporan.lansia.foto_url}
        size="md"
      />
      <div className="flex min-w-0 flex-col items-start gap-1">
        <h2 className="truncate text-h3 text-navy">{laporan.lansia.nama_lengkap}</h2>
        <p className="text-body-s text-text-2">{`${tanggalLengkap(laporan.tanggal)} · ${formatJam(laporan.jam)}`}</p>
        <p className="text-caption text-text-2">{`Relawan: ${laporan.relawan.join(" & ")}`}</p>
        <BadgePrioritas prioritas={laporan.lansia.prioritas} />
      </div>
    </div>
  );
}

/**
 * Laporan Kunjungan (PRD 6.4, Figma 2.3). Simpan Draf keeps the status;
 * Kirim Laporan sends it. A sent report opens read-only.
 */
export function LaporanForm({ laporan, action, fotoActions }: LaporanFormProps) {
  const router = useRouter();
  const readOnly = laporan.status === "selesai";
  const jadwal = jadwalHref({ tanggal: laporan.tanggal, tab: "hari" });
  const [draft, setDraft] = useState<LaporanDraft>(() => emptyLaporan(laporan));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<"draf" | "kirim" | null>(null);
  const [saved, setSaved] = useState(false);
  const [foto, setFoto] = useState<FotoBaru | null>(null);
  const [adaFoto, setAdaFoto] = useState(laporan.foto_url !== null);
  /** A picked photo waiting for the full-gallery warning (Revisi 1 §6.1 no. 4). */
  const [tertunda, setTertunda] = useState<FotoBaru | null>(null);
  const [focusError, setFocusError] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // One-shot focus request, so typing never moves focus (#76).
  useEffect(() => {
    if (!focusError) return;
    const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    const target = invalid?.matches("input, select, textarea") ? invalid : invalid?.querySelector<HTMLElement>("input, button");
    target?.focus();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot request, cleared after use
    setFocusError(false);
  }, [focusError]);

  const set = <K extends keyof LaporanDraft>(key: K, value: LaporanDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)));
    setSaved(false);
  };

  const showErrors = (found: Record<string, string>) => {
    setErrors(found);
    setFocusError(true);
  };

  const upload = async (file: FotoBaru) => {
    try {
      return await uploadFoto(fotoActions, laporan.id, file, laporan.tanggal);
    } catch {
      return FOTO_FAILED;
    }
  };

  /** Uploads a chosen photo first; returns an error message or null. */
  const unggahFoto = async (): Promise<string | null> => {
    if (!foto) return null;
    const error = await upload(foto);
    if (!error) {
      setFoto(null);
      setAdaFoto(true);
    }
    return error;
  };

  const simpan = async (kirim: boolean) => {
    if (kirim) {
      const checked = laporanSchema(true).safeParse(draft);
      if (!checked.success) return showErrors(firstErrors(checked.error));
    }
    setSaving(kirim ? "kirim" : "draf");
    try {
      const fotoError = await unggahFoto();
      if (fotoError) {
        showErrors({ foto: fotoError });
      } else {
        const result = await action(laporan.id, draft, kirim);
        if (result.ok && kirim) return router.push(`/kunjungan/${laporan.id}/terkirim`);
        if (result.ok) setSaved(true);
        else showErrors(result.errors);
      }
    } catch {
      showErrors({ form: SAVE_FAILED });
    }
    setSaving(null);
  };

  const kegiatan: readonly string[] = draft.kegiatan_dilakukan;
  const rekomendasi = REKOMENDASI_PRIORITAS.map((o) =>
    o.value === "tetap" ? { ...o, label: `Tetap ${laporan.lansia.prioritas ?? "belum dinilai"}` } : o,
  );

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex min-h-16 items-center gap-3 px-4 pt-3 pb-2">
        <BackLink href={jadwal} />
        <h1 className="truncate text-h2 text-navy">Laporan Kunjungan</h1>
      </header>

      <form
        ref={formRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void simpan(true);
        }}
        className="flex flex-1 flex-col"
      >
        <div className="flex flex-col gap-4 px-4 pb-6">
          <KunjunganRingkas laporan={laporan} />
          {errors.form && (
            <p role="alert" className="rounded-2xl bg-p1-bg px-4 py-3 text-body-s text-p1">
              {errors.form}
            </p>
          )}
          {saved && (
            <p role="status" className="rounded-2xl bg-success-bg px-4 py-3 text-body-s text-success">
              Draf tersimpan.
            </p>
          )}

          <fieldset aria-label="Isi laporan" disabled={readOnly} className="flex min-w-0 flex-col gap-4">
            <FormCard icon={UserRound} title="Kehadiran">
              <ChipGroup
                label="Pilih salah satu *"
                options={KEHADIRAN}
                value={draft.kehadiran}
                error={errors.kehadiran}
                onChange={(v) => set("kehadiran", v)}
              />
            </FormCard>

            {draft.kehadiran === "bertemu" && (
              <FormCard icon={Activity} title="Kondisi saat kunjungan" subtitle="Pilih yang paling sesuai">
                <OptionGroup
                  name="kondisi"
                  label="Kondisi *"
                  options={KONDISI_KUNJUNGAN}
                  value={draft.kondisi}
                  error={errors.kondisi}
                  onChange={(v) => set("kondisi", v)}
                />
              </FormCard>
            )}

            <FormCard icon={ClipboardCheck} title="Kegiatan yang dilakukan">
              {KEGIATAN_KUNJUNGAN.map((o) => (
                <CheckboxCard
                  key={o.value}
                  label={o.label}
                  checked={kegiatan.includes(o.value)}
                  onChange={(on) =>
                    set("kegiatan_dilakukan", on ? [...kegiatan, o.value] : kegiatan.filter((v) => v !== o.value))
                  }
                />
              ))}
            </FormCard>

            <FormCard icon={Heart} title="Cek sederhana" subtitle="Opsional">
              <div className="grid grid-cols-2 gap-3">
                <TextInput
                  label="Tekanan darah"
                  placeholder="mis. 150/95"
                  maxLength={20}
                  value={draft.tekanan_darah}
                  error={errors.tekanan_darah}
                  onChange={(e) => set("tekanan_darah", e.target.value)}
                />
                <TextInput
                  label="Gula darah"
                  placeholder="—"
                  maxLength={20}
                  value={draft.gula_darah}
                  error={errors.gula_darah}
                  onChange={(e) => set("gula_darah", e.target.value)}
                />
              </div>
            </FormCard>

            <FormCard icon={Gift} title="Kebutuhan baru" subtitle="Dirangkum untuk koordinator">
              <MultiChipGroup
                label="Pilih yang sesuai"
                options={KEBUTUHAN_BARU}
                value={draft.kebutuhan_baru}
                error={errors.kebutuhan_baru}
                onChange={(v) => set("kebutuhan_baru", v)}
              />
            </FormCard>

            <FormCard icon={Star} title="Rekomendasi prioritas" subtitle="Ditinjau koordinator; prioritas tidak langsung berubah">
              <ChipGroup
                label="Pilih rekomendasi"
                options={rekomendasi}
                value={draft.rekomendasi_prioritas}
                error={errors.rekomendasi_prioritas}
                onChange={(v) => set("rekomendasi_prioritas", v)}
              />
            </FormCard>

            {readOnly ? (
              <FormCard icon={Camera} title="Foto & catatan">
                {laporan.foto_url ? (
                  // Short-lived signed URL: nothing for the image optimizer to cache.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={laporan.foto_url} alt="Foto kunjungan" className="w-full rounded-2xl object-cover" />
                ) : (
                  <p className="text-body-s text-text-2">
                    {laporan.ada_foto ? "Foto kunjungan sudah tidak ada di galeri." : "Tidak ada foto."}
                  </p>
                )}
                <TextareaInput label="Catatan kunjungan" value={draft.catatan_laporan} readOnly />
              </FormCard>
            ) : (
              <FotoField
                title="Foto & catatan"
                subtitle="Foto opsional, 1 foto"
                file={foto}
                onChange={(f) => {
                  if (f && laporan.galeriPenuh && !adaFoto) return setTertunda(f);
                  setFoto(f);
                  setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== "foto")));
                }}
                disabled={!laporan.lansia.setuju_difoto}
                disabledNote="Lansia tidak setuju difoto, jadi foto tidak bisa ditambahkan."
                adaFoto={adaFoto}
                error={errors.foto}
              >
                <TextareaInput
                  label="Catatan kunjungan"
                  maxLength={1000}
                  value={draft.catatan_laporan}
                  error={errors.catatan_laporan}
                  onChange={(e) => set("catatan_laporan", e.target.value)}
                />
              </FotoField>
            )}
            {tertunda && (
              <PeringatanPenuh
                tanggal={formatTanggal(laporan.galeriPenuh)}
                onLanjut={() => {
                  setFoto(tertunda);
                  setTertunda(null);
                }}
                onBatal={() => setTertunda(null)}
              />
            )}
          </fieldset>
        </div>

        <ActionBar>
          {readOnly ? (
            <Link href={jadwal} className={buttonClasses("primary")}>
              Kembali ke Jadwal
            </Link>
          ) : (
            <>
              <Button variant="secondary" disabled={saving !== null} onClick={() => void simpan(false)}>
                {saving === "draf" ? "Menyimpan…" : "Simpan Draf"}
              </Button>
              <Button type="submit" disabled={saving !== null}>
                {saving === "kirim" ? "Mengirim…" : "Kirim Laporan"}
              </Button>
            </>
          )}
        </ActionBar>
      </form>
    </main>
  );
}
