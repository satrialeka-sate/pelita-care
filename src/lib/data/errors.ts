/**
 * Error shown to users and written to logs. Postgres messages can quote row
 * values (e.g. a NIK in a unique violation), so only a fixed Indonesian
 * message and the error code are kept (PRD 9: no personal data in logs).
 */
export class DataError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "DataError";
  }
}

/** Throws a DataError carrying only the code of a Supabase error. */
export function failIf(error: { code?: string } | null, message: string): void {
  if (error) throw new DataError(message, error.code);
}
