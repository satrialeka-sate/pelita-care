import type { Metadata } from "next";
import { KUNJUNGAN_MENU } from "@/components/menus/menus";
import { ModuleMenu } from "@/components/menus/module-menu";

export const metadata: Metadata = { title: "Kunjungan Lansia · Pelita Care" };

// PRD 6.1: no weekly summary card or "Perlu dikunjungi segera" list.
export default function KunjunganMenu() {
  return (
    <ModuleMenu
      title="Kunjungan Lansia"
      iconSrc="/brand/icon-kunjungan.png"
      iconAlt="Ikon Kunjungan Lansia"
      items={KUNJUNGAN_MENU}
    />
  );
}
