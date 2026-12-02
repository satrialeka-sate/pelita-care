// Header keamanan wajib (PRD bagian 9).
export const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

export async function headersConfig() {
  return [{ source: "/:path*", headers: securityHeaders }];
}
