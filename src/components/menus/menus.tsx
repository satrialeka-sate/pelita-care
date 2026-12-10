import Image from "next/image";
import {
  BookOpen,
  Calendar,
  CarFront,
  ChartColumn,
  FileText,
  Gift,
  Heart,
  Pencil,
  Plus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { MenuItem } from "@/components/ui/menu-list";
import { cn } from "@/components/ui/cn";

/** Colored square with a white icon (Beranda menus 3-7, Figma 1.1). */
function Tile({ icon: Icon, className }: { icon: LucideIcon; className: string }) {
  return (
    <span
      data-tile
      className={cn("flex size-10 items-center justify-center rounded-xl text-white", className)}
    >
      <Icon className="size-6" strokeWidth={2.25} />
    </span>
  );
}

function Artwork({ src }: { src: string }) {
  return <Image src={src} alt="" width={40} height={40} className="size-10 rounded-xl object-cover" />;
}

const Outline = ({ icon: Icon }: { icon: LucideIcon }) => (
  <Icon className="size-7 text-primary" strokeWidth={1.75} />
);

// Route tables: PRD 5.1, 5.2, 6.1. Titles are numbered by MenuList.

export const MAIN_MENU: readonly MenuItem[] = [
  { title: "Database & Mapping Lansia", icon: <Artwork src="/brand/icon-database.png" />, href: "/database" },
  { title: "Kunjungan Lansia", icon: <Artwork src="/brand/icon-kunjungan.png" />, href: "/kunjungan" },
  { title: "Healthy Senior Program", icon: <Tile icon={Heart} className="bg-accent-pink" />, underConstruction: true },
  { title: "Berbagi", icon: <Tile icon={Gift} className="bg-p3-fill" />, underConstruction: true },
  { title: "Antar Lansia", icon: <Tile icon={CarFront} className="bg-p4-fill" />, underConstruction: true },
  { title: "Keuangan", icon: <Tile icon={Wallet} className="bg-primary" />, underConstruction: true },
  { title: "Report", icon: <Tile icon={FileText} className="bg-navy" />, underConstruction: true },
];

export const DATABASE_MENU: readonly MenuItem[] = [
  { title: "Profil Lansia", icon: <Outline icon={Users} />, href: "/database/lansia" },
  { title: "Input & Update Data Lansia", icon: <Outline icon={Pencil} />, href: "/database/lansia/baru" },
  { title: "Infografik Data Lansia", icon: <Outline icon={ChartColumn} />, href: "/database/infografik" },
  { title: "Panduan Database", icon: <Outline icon={BookOpen} />, href: "/database/panduan" },
];

export const KUNJUNGAN_MENU: readonly MenuItem[] = [
  { title: "Input Jadwal Kunjungan", icon: <Outline icon={Plus} />, href: "/kunjungan/baru" },
  { title: "Jadwal Kunjungan", icon: <Outline icon={Calendar} />, href: "/kunjungan/jadwal" },
  { title: "Infografik Kunjungan", icon: <Outline icon={ChartColumn} />, href: "/kunjungan/infografik" },
];
