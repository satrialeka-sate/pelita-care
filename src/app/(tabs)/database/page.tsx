import type { Metadata } from "next";
import { DATABASE_MENU } from "@/components/menus/menus";
import { ModuleMenu } from "@/components/menus/module-menu";

export const metadata: Metadata = { title: "Database & Mapping Lansia · Pelita Care" };

// PRD 5.2
export default function DatabaseMenu() {
  return (
    <ModuleMenu
      title="Database & Mapping Lansia"
      iconSrc="/brand/icon-database.png"
      iconAlt="Ikon Database & Pemetaan Lansia"
      items={DATABASE_MENU}
    />
  );
}
