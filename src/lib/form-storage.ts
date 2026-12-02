import { STEP_COUNT, type LansiaDraft } from "./lansia-schema";

// PRD 5.5: the form keeps its values in sessionStorage until step 8, so a
// reload or an accidental close of the page does not lose them. The tab's
// sessionStorage is cleared when the tab closes and after saving.

const VERSION = 1;

type Stored = { step: number; draft: LansiaDraft };

export const draftKey = (id?: string) => `pelita:lansia-form:${id ?? "baru"}`;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** The stored step and draft, or null when absent, corrupt, or from another version. */
export function loadDraft(storage: Storage, key: string, fallback: LansiaDraft): Stored | null {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "null");
    if (!isObject(value) || value.v !== VERSION || !isObject(value.draft)) return null;
    const step = value.step;
    if (typeof step !== "number" || !Number.isInteger(step) || step < 1 || step > STEP_COUNT) return null;
    return { step, draft: { ...fallback, ...value.draft } };
  } catch {
    return null;
  }
}

export function saveDraft(storage: Storage, key: string, step: number, draft: LansiaDraft): void {
  try {
    storage.setItem(key, JSON.stringify({ v: VERSION, step, draft }));
  } catch {
    // Storage full or blocked: the form still works, it just will not survive a reload.
  }
}

export function clearDraft(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Nothing to clear.
  }
}
