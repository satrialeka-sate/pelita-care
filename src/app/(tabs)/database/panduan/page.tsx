import type { Metadata } from "next";
import { PanduanDatabase } from "@/components/panduan/panduan";
import { AppBar } from "@/components/ui/app-bar";

export const metadata: Metadata = { title: "Panduan Database · Pelita Care" };

// PRD 5.8: static page; the BottomNav (tabs layout) lights the Panduan tab.
export default function PanduanPage() {
  return (
    <main className="flex flex-1 flex-col pb-8">
      <AppBar title="Panduan Database" backHref="/database" />
      <PanduanDatabase />
    </main>
  );
}
