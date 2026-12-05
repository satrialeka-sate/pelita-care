import { useId } from "react";
import { Activity, CircleCheck, Heart, House, IdCard, Lock, Phone, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/cn";
import type { DetailSection } from "@/lib/lansia-detail";

const ICONS: Record<DetailSection["id"], LucideIcon> = {
  identitas: IdCard,
  alamat: House,
  kontak: Phone,
  kesehatan: Activity,
  kebutuhan: Heart,
  ekonomi: Wallet,
};

/** Card header shared by every detail group (icon tile, title, subtitle, optional lock). */
export function SectionHeader({
  id,
  icon: Icon,
  title,
  subtitle,
  locked,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  locked?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Icon className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id={id} className="text-h3 text-navy">
          {title}
        </h2>
        <p className="text-caption text-text-2">{subtitle}</p>
      </div>
      {locked && <Lock aria-label="Data sensitif" role="img" className="size-5 shrink-0 text-text-2" />}
    </div>
  );
}

/** One label-value group of the detail page (PRD 5.4). */
export function DetailSectionCard({ section }: { section: DetailSection }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-3xl bg-surface p-4 shadow-sm">
      <SectionHeader
        id={headingId}
        icon={ICONS[section.id]}
        title={section.title}
        subtitle={section.subtitle}
        locked={section.locked}
      />
      <dl className="mt-3 divide-y divide-border">
        {section.rows.map((row, i) => (
          <div key={`${row.label}-${i}`} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-3">
            <dt className="text-body-s text-text-2">{row.label}</dt>
            <dd className="flex items-start justify-between gap-2 text-body-s font-semibold text-text">
              <span className={cn("min-w-0 break-words", row.tone === "danger" && "text-danger", row.tone === "muted" && "text-text-2")}>{row.value}</span>
              {row.verified && <CircleCheck aria-label="Terverifikasi" role="img" className="size-5 shrink-0 text-success" />}
              {row.locked && !row.verified && <Lock aria-label="Disamarkan" role="img" className="size-4 shrink-0 text-text-2" />}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
