import { useId, type ReactNode } from "react";
import { Chip } from "@/components/ui/chip";
import { OptionCard } from "@/components/ui/option-card";
import type { Option } from "@/lib/options";

type GroupProps = { label: string; error?: string };

/** Labelled group with its error read out with the group (PRD 5.5: short message under the field). */
function Group({
  label,
  error,
  role,
  className,
  children,
}: GroupProps & { role: "group" | "radiogroup"; className: string; children: ReactNode }) {
  const labelId = useId();
  const errorId = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-label text-text-2">
        {label}
      </span>
      <div
        role={role}
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        className={className}
      >
        {children}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-body-s text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Single choice as chips. Optional groups can be cleared by tapping the chosen chip. */
export function ChipGroup({
  options,
  value,
  onChange,
  clearable,
  ...group
}: GroupProps & {
  options: readonly Option[];
  value: string;
  onChange: (value: string) => void;
  clearable?: boolean;
}) {
  return (
    <Group {...group} role="group" className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Chip
          key={o.value}
          selected={o.value === value}
          onClick={() => onChange(clearable && o.value === value ? "" : o.value)}
        >
          {o.label}
        </Chip>
      ))}
    </Group>
  );
}

/** Multiple choice as chips. */
export function MultiChipGroup({
  options,
  value,
  onChange,
  ...group
}: GroupProps & { options: readonly Option[]; value: readonly string[]; onChange: (value: string[]) => void }) {
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <Group {...group} role="group" className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Chip key={o.value} selected={value.includes(o.value)} onClick={() => toggle(o.value)}>
          {o.label}
        </Chip>
      ))}
    </Group>
  );
}

/** Single choice as radio cards with a description line. */
export function OptionGroup({
  name,
  options,
  value,
  onChange,
  ...group
}: GroupProps & { name: string; options: readonly Option[]; value: string; onChange: (value: string) => void }) {
  return (
    <Group {...group} role="radiogroup" className="flex flex-col gap-3">
      {options.map((o) => (
        <OptionCard
          key={o.value}
          name={name}
          value={o.value}
          title={o.label}
          description={o.description}
          checked={o.value === value}
          onChange={onChange}
        />
      ))}
    </Group>
  );
}
