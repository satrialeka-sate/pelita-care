"use client";

import { Bell, CalendarDays, ClipboardCheck, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ChipGroup } from "@/components/lansia/form/choice-groups";
import { FormCard } from "@/components/lansia/form/form-card";
import { ActionBar } from "@/components/ui/action-bar";
import { BackLink } from "@/components/ui/back-link";
import { Button, buttonClasses } from "@/components/ui/button";
import { CheckboxCard } from "@/components/ui/checkbox-card";
import { Chip } from "@/components/ui/chip";
import { DateInput, SelectInput, TextareaInput } from "@/components/ui/input";
import type { LansiaPilihan, SimpanJadwalResult } from "@/lib/data/kunjungan";
import type { RelawanOption } from "@/lib/data/relawan";
import { emptyJadwal, jadwalSchema, type JadwalDraft } from "@/lib/kunjungan-schema";
import { JAM_KUNJUNGAN, JENIS_KUNJUNGAN, KEGIATAN_KUNJUNGAN, PENGINGAT } from "@/lib/options";
import { firstErrors } from "@/lib/schema-utils";
import { LansiaPicker } from "./lansia-picker";

export type JadwalFormProps = {
  today: string;
  relawan: readonly RelawanOption[];
  /** From ?lansia=<id>; null shows the search. */
  initialLansia: LansiaPilihan | null;
  action: (draft: JadwalDraft) => Promise<SimpanJadwalResult>;
  cari: (text: string) => Promise<LansiaPilihan[]>;
};

const SAVE_FAILED = "Jadwal belum tersimpan. Periksa koneksi lalu coba lagi.";
const MENU = "/kunjungan";

/** "Tidak perlu" excludes the other reminders. */
function togglePengingat(current: readonly string[], value: string): string[] {
  if (value === "tidak_perlu") return current.includes(value) ? [] : [value];
  const rest = current.filter((v) => v !== "tidak_perlu");
  return rest.includes(value) ? rest.filter((v) => v !== value) : [...rest, value];
}

/** Input Jadwal Kunjungan (PRD 6.2, Figma 2.1). Saved schedules open on their date. */
export function JadwalForm({ today, relawan, initialLansia, action, cari }: JadwalFormProps) {
  const router = useRouter();
  const searchId = useId();
  const kegiatanErrorId = useId();
  const [lansia, setLansia] = useState(initialLansia);
  const [draft, setDraft] = useState<JadwalDraft>(() => emptyJadwal(today, initialLansia ?? undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [focus, setFocus] = useState<"error" | "search" | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // A focus request is used once, then cleared, so typing never moves focus (#76).
  useEffect(() => {
    if (!focus) return;
    if (focus === "search") document.getElementById(searchId)?.focus();
    if (focus === "error") {
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      const target = invalid?.matches("input, select, textarea") ? invalid : invalid?.querySelector<HTMLElement>("input, button");
      target?.focus();
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot request, cleared after use
    setFocus(null);
  }, [focus, searchId]);

  const set = <K extends keyof JadwalDraft>(key: K, value: JadwalDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)));
  };

  const pilihLansia = (next: LansiaPilihan | null) => {
    setLansia(next);
    set("lansia_id", next?.id ?? "");
    // PRD 6.2: Relawan 1 defaults to the lansia's PIC.
    if (next?.pic_relawan_id && !draft.relawan_1_id) set("relawan_1_id", next.pic_relawan_id);
    setFocus(next ? null : "search");
  };

  const showErrors = (found: Record<string, string>) => {
    setErrors(found);
    setFocus("error");
  };

  const save = async () => {
    setSaving(true);
    try {
      const result = await action(draft);
      if (result.ok) {
        router.push(`/kunjungan/jadwal?tanggal=${result.tanggal}`);
        return;
      }
      showErrors(result.errors);
    } catch {
      showErrors({ form: SAVE_FAILED });
    }
    setSaving(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const checked = jadwalSchema(today).safeParse(draft);
    if (!checked.success) return showErrors(firstErrors(checked.error));
    void save();
  };

  const relawanOptions = relawan.map((r) => ({ value: r.id, label: r.nama }));
  const kegiatan: readonly string[] = draft.rencana_kegiatan;
  const pengingat: readonly string[] = draft.pengingat;

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex min-h-16 items-center gap-3 px-4 pt-3 pb-2">
        <BackLink href={MENU} />
        <h1 className="truncate text-h2 text-navy">Jadwal Kunjungan Baru</h1>
      </header>

      <form ref={formRef} noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
        <div className="flex flex-col gap-4 px-4 pb-6">
          {errors.form && (
            <p role="alert" className="rounded-2xl bg-p1-bg px-4 py-3 text-body-s text-p1">
              {errors.form}
            </p>
          )}

          <FormCard>
            <span className="text-label text-text-2">Lansia yang dikunjungi *</span>
            <LansiaPicker
              selected={lansia}
              onSelect={pilihLansia}
              cari={cari}
              searchId={searchId}
              error={errors.lansia_id}
            />
          </FormCard>

          <FormCard icon={CalendarDays} title="Waktu Kunjungan">
            <div className="grid grid-cols-2 gap-3">
              <DateInput
                label="Tanggal *"
                min={today}
                value={draft.tanggal}
                error={errors.tanggal}
                onChange={(e) => set("tanggal", e.target.value)}
              />
              <SelectInput
                label="Jam *"
                placeholder="Pilih"
                options={JAM_KUNJUNGAN}
                value={draft.jam}
                error={errors.jam}
                onChange={(e) => set("jam", e.target.value)}
              />
            </div>
            <ChipGroup
              label="Jenis Kunjungan *"
              options={JENIS_KUNJUNGAN}
              value={draft.jenis}
              error={errors.jenis}
              onChange={(v) => set("jenis", v)}
            />
          </FormCard>

          <FormCard icon={ClipboardCheck} title="Rencana Kegiatan" subtitle="Centang yang akan dilakukan">
            <div
              className="flex flex-col gap-3"
              aria-invalid={errors.rencana_kegiatan ? true : undefined}
              aria-describedby={errors.rencana_kegiatan ? kegiatanErrorId : undefined}
            >
              {KEGIATAN_KUNJUNGAN.map((o) => (
                <CheckboxCard
                  key={o.value}
                  label={o.label}
                  checked={kegiatan.includes(o.value)}
                  onChange={(on) =>
                    set(
                      "rencana_kegiatan",
                      on ? [...kegiatan, o.value] : kegiatan.filter((v) => v !== o.value),
                    )
                  }
                />
              ))}
            </div>
            {errors.rencana_kegiatan && (
              <p id={kegiatanErrorId} role="alert" className="text-body-s text-danger">
                {errors.rencana_kegiatan}
              </p>
            )}
          </FormCard>

          <FormCard icon={Users} title="Relawan Pendamping" subtitle="Setiap lansia didampingi 1–2 warga">
            <SelectInput
              label="Relawan 1 *"
              placeholder="Pilih relawan"
              options={relawanOptions}
              value={draft.relawan_1_id}
              error={errors.relawan_1_id}
              onChange={(e) => set("relawan_1_id", e.target.value)}
            />
            <SelectInput
              label="Relawan 2"
              placeholder="Pilih relawan (opsional)"
              options={relawanOptions}
              value={draft.relawan_2_id}
              error={errors.relawan_2_id}
              onChange={(e) => set("relawan_2_id", e.target.value)}
            />
          </FormCard>

          <FormCard icon={Bell} title="Pengingat & Catatan">
            <div className="flex flex-col gap-2">
              <span className="text-label text-text-2">Kirim pengingat ke relawan</span>
              <div role="group" aria-label="Kirim pengingat ke relawan" className="flex flex-wrap gap-2">
                {PENGINGAT.map((o) => (
                  <Chip
                    key={o.value}
                    selected={pengingat.includes(o.value)}
                    onClick={() => set("pengingat", togglePengingat(pengingat, o.value))}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
            <TextareaInput
              label="Catatan untuk relawan"
              maxLength={500}
              value={draft.catatan_relawan}
              error={errors.catatan_relawan}
              onChange={(e) => set("catatan_relawan", e.target.value)}
            />
          </FormCard>
        </div>

        <ActionBar>
          <Link href={MENU} className={buttonClasses("secondary")}>
            Batal
          </Link>
          <Button type="submit" disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan Jadwal"}
          </Button>
        </ActionBar>
      </form>
    </main>
  );
}
