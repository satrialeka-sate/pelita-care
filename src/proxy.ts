import { NextResponse, type NextRequest } from "next/server";
import { isAuthorized } from "@/lib/auth/basic-auth";

// Gerbang akses sementara fase 1 (PRD bagian 9): semua halaman butuh
// Basic Auth sampai login + RBAC dibuat.
export function proxy(request: NextRequest) {
  const allowed = isAuthorized(request.headers.get("authorization"), {
    user: process.env.APP_ACCESS_USER,
    password: process.env.APP_ACCESS_PASSWORD,
  });

  if (allowed) return NextResponse.next();

  return new NextResponse("Perlu kata sandi.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Pelita Care", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}

// Logos and fonts are public brand assets (no personal data); they must be
// reachable without auth because next/image fetches them server-side.
export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|fonts/|favicon.ico).*)"],
};
