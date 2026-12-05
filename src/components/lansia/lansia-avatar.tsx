import { cn } from "@/components/ui/cn";
import { initials } from "@/lib/format";
import { isPrioritas, type Prioritas } from "@/lib/options";

// Literal class names so Tailwind keeps them.
const AVATAR_COLOR: Record<Prioritas, string> = {
  P1: "bg-p1-bg text-p1",
  P2: "bg-p2-bg text-p2",
  P3: "bg-p3-bg text-p3",
  P4: "bg-p4-bg text-p4",
};

/** Initials colour by priority; grey for "Belum dinilai" (Revisi 1 §5.5). */
export const avatarColor = (prioritas: string | null) =>
  isPrioritas(prioritas) ? AVATAR_COLOR[prioritas] : "bg-input text-text-2";

// Revisi 1 §3.1: square with slightly rounded corners, never round.
const SIZE = {
  sm: { box: "size-12 rounded-xl text-label", px: 48 },
  md: { box: "size-14 rounded-xl text-label", px: 56 },
  lg: { box: "size-20 rounded-2xl text-h2", px: 80 },
} as const;

type LansiaAvatarProps = {
  nama: string;
  prioritas: string | null;
  /** Signed thumbnail URL of the newest photo, or null for initials. */
  fotoUrl: string | null;
  size: keyof typeof SIZE;
  /** "" where the name is written next to it (lists); "Foto <nama>" elsewhere. */
  alt?: string;
};

/** The lansia's newest photo, or initials in the priority colour. */
export function LansiaAvatar({ nama, prioritas, fotoUrl, size, alt = "" }: LansiaAvatarProps) {
  const { box, px } = SIZE[size];
  if (fotoUrl) {
    return (
      // Signed, short-lived Storage URL of a 256 px thumbnail: nothing for the optimizer to do.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fotoUrl}
        alt={alt}
        width={px}
        height={px}
        loading="lazy"
        decoding="async"
        className={cn("shrink-0 bg-input object-cover", box)}
      />
    );
  }
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center", box, avatarColor(prioritas))}>
      {initials(nama)}
    </span>
  );
}
