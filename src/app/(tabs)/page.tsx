import { MAIN_MENU } from "@/components/menus/menus";
import { PelitaLogo } from "@/components/menus/pelita-logo";
import { LogoHeader } from "@/components/ui/logo-header";
import { MenuList } from "@/components/ui/menu-list";
import { TitlePill } from "@/components/ui/title-pill";

// Beranda (PRD 5.1): no greeting, notifications or summary cards.
export default function Beranda() {
  return (
    <main className="flex flex-1 flex-col">
      <LogoHeader />
      <div className="px-4 pt-2">
        <TitlePill>Menu Utama</TitlePill>
      </div>
      <div className="relative flex-1 px-6 pt-6 pb-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-4 flex justify-center"
        >
          <PelitaLogo width={300} faint />
        </div>
        <nav aria-label="Menu Utama" className="relative">
          <MenuList items={MAIN_MENU} size="lg" />
        </nav>
      </div>
    </main>
  );
}
