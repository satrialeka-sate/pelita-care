"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ActionBar } from "@/components/ui/action-bar";
import { Button, buttonClasses } from "@/components/ui/button";
import type { RelawanOption } from "@/lib/data/relawan";
import type { SimpanResult } from "@/lib/data/simpan-lansia";
import { clearDraft, draftKey, loadDraft, saveDraft } from "@/lib/form-storage";
import type { FotoBaru } from "@/lib/foto-olah";
import { uploadFoto, type FotoActions } from "@/lib/foto-upload";
import { kelengkapanDraft, type IsianKurang } from "@/lib/kelengkapan";
import { firstErrors, lansiaSchema, STEP_COUNT, stepOfField, stepSchema, type LansiaDraft } from "@/lib/lansia-schema";
import { saranPrioritas } from "@/lib/saran-prioritas";
import { FormProgress } from "./form-progress";
import { KonfirmasiSheet } from "./konfirmasi-sheet";
import { STEPS, type StepProps } from "./steps";

export type LansiaFormProps = {
  /** Set when editing; the add form has none. */
  id?: string;
  today: string;
  initialDraft: LansiaDraft;
  relawan: readonly RelawanOption[];
  /** Where Kembali on step 1 leads (list when adding, detail when editing). */
  cancelHref: string;
  action: (draft: LansiaDraft, id?: string) => Promise<SimpanResult>;
  /** Server Actions for the photo upload in step 8 (#57). */
  fotoActions: FotoActions;
  /** A photo is already stored (edit form). */
  adaFoto?: boolean;
  /** Step to open on (edit links from the detail page); wins over a stored step. */
  initialStep?: number;
};

const SAVE_FAILED = "Data belum tersimpan. Periksa koneksi lalu coba lagi.";
const FOTO_FAILED = "Foto gagal diunggah.";
const FOTO_GAGAL = "Data tersimpan, tapi foto gagal diunggah. Coba lagi dari Detail Lansia.";
const BACK_BUTTON =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-navy shadow-sm " +
  "focus-visible:outline-2 focus-visible:outline-primary";

/** Moves focus after a render: to the step title on a new step, or to the first invalid field. */
type FocusTarget = "heading" | "error" | null;

/**
 * The 8-step add / edit form (PRD 5.5). Each step is checked with its zod
 * schema before moving on; the whole draft is checked again on the server
 * when saving. The draft lives in sessionStorage until it is saved.
 */
export function LansiaForm({
  id,
  today,
  initialDraft,
  relawan,
  cancelHref,
  action,
  fotoActions,
  adaFoto = false,
  initialStep,
}: LansiaFormProps) {
  const router = useRouter();
  const storageKey = draftKey(id);
  const [step, setStep] = useState(initialStep ?? 1);
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [focus, setFocus] = useState<FocusTarget>(null);
  const [foto, setFoto] = useState<FotoBaru | null>(null);
  // After the data is saved but the photo is not, retry as an update of that row.
  const [savedId, setSavedId] = useState(id);
  // Revisi 1 §5.4: confirmation before saving incomplete data; the consent
  // box is offered only if consent was not given when the sheet opened.
  const [konfirmasi, setKonfirmasi] = useState<{ kurang: IsianKurang[]; tanyaPersetujuan: boolean } | null>(null);
  const restored = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Restore after hydration: sessionStorage does not exist on the server.
  useEffect(() => {
    const stored = loadDraft(sessionStorage, storageKey, initialDraft);
    restored.current = true;
    if (!stored) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from browser storage
    setDraft(stored.draft);
    setStep(initialStep ?? stored.step);
  }, [storageKey, initialDraft, initialStep]);

  useEffect(() => {
    if (restored.current && !saving) saveDraft(sessionStorage, storageKey, step, draft);
  }, [storageKey, step, draft, saving]);

  // A focus request is used once, then cleared: otherwise every keystroke
  // (new errors object) would move focus again and close the keyboard (#76).
  useEffect(() => {
    if (!focus) return;
    if (focus === "heading") headingRef.current?.focus();
    if (focus === "error") {
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      const target = invalid?.matches("input, select, textarea") ? invalid : invalid?.querySelector<HTMLElement>("input, button");
      target?.focus();
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot request, cleared after use
    setFocus(null);
  }, [focus]);

  const set: StepProps["set"] = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key && !k.startsWith(`${key}.`))));
  };

  const goTo = (next: number) => {
    // PRD 8.5: the suggestion is the default priority, the officer may change it.
    if (next === 7 && !draft.prioritas) setDraft((d) => ({ ...d, prioritas: saranPrioritas(d)?.prioritas ?? "" }));
    setErrors({});
    setStep(next);
    setFocus("heading");
  };

  const showErrors = (found: Record<string, string>, atStep = step) => {
    setErrors(found);
    setStep(atStep);
    setFocus("error");
  };

  const upload = async (lansiaId: string, file: FotoBaru) => {
    try {
      return await uploadFoto(fotoActions, lansiaId, file, draft.tanggal_foto);
    } catch {
      return FOTO_FAILED;
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const result = await action(draft, savedId);
      if (result.ok) {
        setSavedId(result.id);
        const fotoError = foto && draft.setuju_difoto ? await upload(result.id, foto) : null;
        if (fotoError) {
          showErrors({ foto: FOTO_GAGAL }, 1);
          setSaving(false);
          return;
        }
        clearDraft(sessionStorage, storageKey);
        router.push(`/database/lansia/${result.id}/tersimpan`);
        return;
      }
      showErrors(result.errors, stepOfField(Object.keys(result.errors)[0]));
    } catch {
      showErrors({ form: SAVE_FAILED });
    }
    setSaving(false);
  };

  /** Check every format, then save, or ask first when fields are still empty. */
  const trySave = () => {
    const checked = lansiaSchema(today).safeParse(draft);
    if (!checked.success) {
      const found = firstErrors(checked.error);
      return showErrors(found, stepOfField(Object.keys(found)[0]));
    }
    if (foto && !draft.tanggal_foto.trim()) return showErrors({ tanggal_foto: "Isi tanggal foto" }, 1);
    const { kurang } = kelengkapanDraft(draft);
    if (kurang.length > 0) return setKonfirmasi({ kurang, tanyaPersetujuan: !draft.setuju_didata });
    void save();
  };

  const closeKonfirmasi = useCallback(() => setKonfirmasi(null), []);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const checked = stepSchema(step, today).safeParse(draft);
    if (!checked.success) return showErrors(firstErrors(checked.error));
    if (step < STEP_COUNT) return goTo(step + 1);
    trySave();
  };

  const { title, subtitle, Component } = STEPS[step - 1];
  const back = () => goTo(step - 1);
  let submitLabel = "Lanjut";
  if (step === STEP_COUNT) submitLabel = saving ? "Menyimpan…" : "Simpan Data";

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex min-h-16 items-center gap-3 px-4 pt-3 pb-2">
        {step === 1 ? (
          <Link href={cancelHref} aria-label="Batal" className={BACK_BUTTON}>
            <ChevronLeft aria-hidden className="size-6" />
          </Link>
        ) : (
          <button type="button" onClick={back} aria-label="Langkah sebelumnya" className={BACK_BUTTON}>
            <ChevronLeft aria-hidden className="size-6" />
          </button>
        )}
        <h1 className="truncate text-h2 text-navy">{id ? "Ubah Data Lansia" : "Tambah Data Lansia"}</h1>
      </header>

      <div className="flex flex-col gap-2 px-4 pb-4">
        <h2 ref={headingRef} tabIndex={-1} className="text-h1 text-navy outline-none">
          {title}
        </h2>
        {subtitle && <p className="text-body-s text-text-2">{subtitle}</p>}
        <FormProgress step={step} total={STEP_COUNT} />
      </div>

      <form ref={formRef} noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
        <div className="flex flex-col gap-4 px-4 pb-6">
          {errors.form && (
            <p role="alert" className="rounded-2xl bg-p1-bg px-4 py-3 text-body-s text-p1">
              {errors.form}
            </p>
          )}
          <Component
            draft={draft}
            errors={errors}
            set={set}
            today={today}
            relawan={relawan}
            foto={foto}
            setFoto={setFoto}
            adaFoto={adaFoto}
          />
        </div>
        <ActionBar
          above={
            step < STEP_COUNT && (
              <Button variant="ghost" onClick={trySave} disabled={saving || !draft.nama_lengkap.trim()}>
                Simpan Sekarang
              </Button>
            )
          }
        >
          {step === 1 ? (
            <Link href={cancelHref} className={buttonClasses("secondary")}>
              Kembali
            </Link>
          ) : (
            <Button variant="secondary" onClick={back} disabled={saving}>
              Kembali
            </Button>
          )}
          <Button type="submit" disabled={saving}>
            {submitLabel}
          </Button>
        </ActionBar>
      </form>
      {konfirmasi && (
        <KonfirmasiSheet
          kurang={konfirmasi.kurang}
          setujuDidata={konfirmasi.tanyaPersetujuan ? draft.setuju_didata : null}
          onSetujuDidata={(value) => set("setuju_didata", value)}
          onSimpan={() => {
            setKonfirmasi(null);
            void save();
          }}
          onBatal={closeKonfirmasi}
        />
      )}
    </main>
  );
}
