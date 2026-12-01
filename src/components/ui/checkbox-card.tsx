import { cn } from "./cn";

type CheckboxCardProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  name?: string;
};

/** Card row with a 24px checkbox (PRD 3). */
export function CheckboxCard({ label, checked, onChange, disabled, name }: CheckboxCardProps) {
  return (
    <label
      data-testid="checkbox-card"
      className={cn(
        "flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border px-4 py-3",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
        checked ? "border-primary bg-surface" : "border-border bg-surface",
      )}
    >
      <input
        type="checkbox"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-6 shrink-0 accent-primary"
      />
      <span className="text-body text-text">{label}</span>
    </label>
  );
}
