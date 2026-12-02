import { z } from "zod";
import type { Option } from "./options";

// Zod building blocks shared by the lansia and kunjungan forms. Every field
// is allow-listed and length-bounded on the client and again on the server.

export const PICK = "Pilih dari daftar";

export const maxLength = (max: number) => `Maksimal ${max} karakter`;

export type ValueOf<T extends readonly Option[]> = T[number]["value"];

/** A required choice from an option list. */
export function oneOf<T extends readonly Option[]>(options: T, error: string) {
  const values: readonly string[] = options.map((o) => o.value);
  return z
    .string()
    .refine((v) => values.includes(v), error)
    .transform((v) => v as ValueOf<T>);
}

/** An optional choice: "" means not chosen and is stored as null. */
export function optionalOneOf<T extends readonly Option[]>(options: T) {
  const values: readonly string[] = options.map((o) => o.value);
  return z
    .string()
    .refine((v) => v === "" || values.includes(v), PICK)
    .transform((v) => (v === "" ? null : (v as ValueOf<T>)));
}

export const requiredText = (error: string, max: number) =>
  z.string().trim().min(1, error).max(max, maxLength(max));

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, maxLength(max))
    .transform((v) => v || null);

/** "YYYY-MM-DD" that exists on the calendar. */
export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** A de-duplicated subset of an option list. */
export function someOf<T extends readonly Option[]>(options: T) {
  const values: readonly string[] = options.map((o) => o.value);
  return z
    .array(z.string())
    .max(options.length * 2, PICK)
    .refine((items) => items.every((v) => values.includes(v)), PICK)
    .transform((items) => [...new Set(items)] as ValueOf<T>[]);
}

/** One message per field, keyed by its dotted path ("kontak_1.no_hp"); root issues go to "form". */
export function firstErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    errors[key] ??= issue.message;
  }
  return errors;
}
