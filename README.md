# Pelita Care

Aplikasi web mobile-first (PWA) untuk pengurus dan relawan Gerakan Pelita Care RW 03 Cempaka Putih Barat.
Fase ini: Modul 1 (Database & Mapping Lansia) dan Modul 2 (Kunjungan Lansia), tanpa login (dikunci Basic Auth) dan **hanya berisi data fiktif**.

## Stack

Next.js 16 (App Router, TypeScript strict) · Tailwind CSS 4 · Supabase (Postgres + Storage, Singapore) · Vercel · Vitest + React Testing Library.

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local   # isi nilainya, jangan di-commit
npm run dev
```

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm test` | Unit test (Vitest) |
| `npm run coverage` | Unit test + laporan coverage (ambang 100%) |
| `npm run e2e` | E2E Playwright di 390 px terhadap Supabase **lokal** (`npx supabase start`); tidak pernah memakai produksi |
| `npm run test:db` | Tes skema database (pgTAP) di Supabase lokal; jalankan `npx supabase db start` dulu (butuh Docker) |

## Alur Git

`feature/<issue>-<ringkas>` → PR ke `develop` → rilis ke `main`. Commit memakai Conventional Commits; fitur yang diuji memakai alur TDD `[RED]` → `[GREEN]` → `[REFACTOR]`. Mitigasi keamanan menyebut ID OWASP di pesan commit.

## Desain

Figma "Pelita Care – Prototype Mobile". Tangkapan layar yang sudah diambil disimpan di `docs/design/` supaya tidak menghabiskan kuota Figma MCP.

Font Satoshi (Fontshare, lisensi ITF FFL di `public/fonts/FFL.txt`), fallback Plus Jakarta Sans.
