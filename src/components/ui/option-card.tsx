import { cn } from "./cn";

type OptionCardProps = {
  name: string;
  value: string;
  title: string;
  description?: string;
  checked: boolean;
  onChange: (value: string) => void;
};

/** Radio card: title + one short line of description (PRD 3). */
export function OptionCard({
  name,
  value,
  title,
  description,
  checked,
  onChange,
}: OptionCardProps) {
  return (
    <label
      data-testid="option-card"
      className={cn(
        "flex min-h-12 cursor-pointer items-start gap-3 rounded-[14px] border p-4",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
        checked ? "border-primary bg-primary-soft" : "border-border bg-surface",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="mt-0.5 size-6 shrink-0 accent-primary"
      />
      <span className="flex flex-col">
        <span className="text-body-l text-text">{title}</span>
        {description && <span className="text-body-s text-text-2">{description}</span>}
      </span>
    </label>
  );
}
