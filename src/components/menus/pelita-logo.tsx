import Image from "next/image";
import { cn } from "@/components/ui/cn";

// Intrinsic size of public/brand/logo-pelita.png
const WIDTH = 320;
const HEIGHT = 281;

/** Pelita logo; `faint` is the watermark behind Menu Utama (PRD 3). */
export function PelitaLogo({ width, faint = false }: { width: number; faint?: boolean }) {
  return (
    <Image
      src="/brand/logo-pelita.png"
      alt={faint ? "" : "Logo Pelita – Hadir, Peduli, Melayani"}
      width={width}
      height={Math.round((width * HEIGHT) / WIDTH)}
      className={cn("h-auto max-w-full", faint && "opacity-20")}
    />
  );
}
