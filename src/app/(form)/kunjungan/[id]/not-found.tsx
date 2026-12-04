import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function KunjunganNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-h3 text-navy">Data kunjungan tidak ditemukan</p>
      <p className="text-body text-text-2">Mungkin jadwalnya dibatalkan atau tautannya keliru.</p>
      <Link href="/kunjungan/jadwal" className={buttonClasses("secondary")}>
        Kembali ke jadwal
      </Link>
    </main>
  );
}
