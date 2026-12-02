// PRD 8.11: sensitive numbers show the first and last 4 digits only.
// Call these on the server so the full value never reaches the browser.

const HIDDEN = "••••";

/** Keeps 4 + 4 digits; anything with 8 or fewer digits is hidden entirely. */
function keepEnds(digits: string, middle: string): string {
  if (digits.length <= 8) return HIDDEN;
  return `${digits.slice(0, 4)} ${middle} ${digits.slice(-4)}`;
}

/** "3171 •••• •••• 0042" */
export function maskNik(nik: string | null): string | null {
  if (!nik) return null;
  return keepEnds(nik.replace(/\D/g, ""), `${HIDDEN} ${HIDDEN}`);
}

/** "0813 •••• 2210". A non-null number always yields a string. */
export function maskPhone(phone: string): string;
export function maskPhone(phone: string | null): string | null;
export function maskPhone(phone: string | null): string | null {
  if (phone === null) return null;
  return keepEnds(phone.replace(/\D/g, ""), HIDDEN);
}
