import Image from "next/image";
import { LogoHeader } from "@/components/ui/logo-header";
import { MenuList, type MenuItem } from "@/components/ui/menu-list";
import { TitlePill } from "@/components/ui/title-pill";
import { PelitaLogo } from "./pelita-logo";

type ModuleMenuProps = {
  title: string;
  iconSrc: string;
  iconAlt: string;
  items: readonly MenuItem[];
};

/**
 * Shared layout of the module menus (Database & Mapping, Kunjungan Lansia):
 * back link + logos, module artwork, yellow title, menu, Pelita logo.
 * A new module menu (Healthy Senior, Berbagi, …) only passes new props.
 */
export function ModuleMenu({ title, iconSrc, iconAlt, items }: ModuleMenuProps) {
  return (
    <main className="flex flex-1 flex-col">
      <LogoHeader backHref="/" />
      <div className="flex flex-col items-center gap-4 px-4 pt-2">
        <Image
          src={iconSrc}
          alt={iconAlt}
          width={92}
          height={102}
          priority
          className="h-auto w-[92px] rounded-[20px]"
        />
        <TitlePill>{title}</TitlePill>
      </div>
      <nav aria-label={`Menu ${title}`} className="px-6 pt-6">
        <MenuList items={items} />
      </nav>
      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <PelitaLogo width={190} />
      </div>
    </main>
  );
}
