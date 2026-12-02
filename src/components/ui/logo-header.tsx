import Image from "next/image";
import { BackLink } from "./back-link";

/** RW 03 logo left, Al-Azhar logo right (Beranda and module menus). */
export function LogoHeader({ backHref }: { backHref?: string }) {
  return (
    <header className="flex items-center gap-3 px-4 pt-3">
      {backHref && <BackLink href={backHref} />}
      <Image
        src="/brand/logo-rw03.png"
        alt="Logo RW 03 Cempaka Putih Barat"
        width={44}
        height={46}
        priority
      />
      <Image
        src="/brand/logo-al-azhar.png"
        alt="Logo Yayasan Masjid Al-Azhar"
        width={52}
        height={42}
        priority
        className="ml-auto"
      />
    </header>
  );
}
