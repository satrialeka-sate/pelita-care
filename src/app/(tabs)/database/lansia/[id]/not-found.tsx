import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function LansiaNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-h3 text-navy">Data lansia tidak ditemukan</p>
      <p className="text-body text-text-2">Mungkin datanya sudah dihapus atau tautannya keliru.</p>
      <Link href="/database/lansia" className={buttonClasses("secondary")}>
        Kembali ke daftar
      </Link>
    </main>
  );
}
