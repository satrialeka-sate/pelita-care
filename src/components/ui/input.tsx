import { useId, type ReactNode } from "react";
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { Calendar, ChevronDown, Lock } from "lucide-react";
import { cn } from "./cn";

type FieldProps = { label: string; help?: string; error?: string; id?: string };

const CONTROL =
  "w-full rounded-[10px] bg-input px-4 text-body text-text placeholder:text-muted " +
  "outline-none focus-visible:ring-2 focus-visible:ring-primary aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger";

/**
 * Shared label + help/error wiring. Error replaces help text so the user sees
 * one short message under the field (PRD 5.5).
 */
function useField({ id, help, error }: Omit<FieldProps, "label">) {
  const generated = useId();
  const fieldId = id ?? generated;
  const messageId = `${fieldId}-msg`;
  const hasMessage = Boolean(error ?? help);
  return {
    fieldId,
    controlProps: {
      id: fieldId,
      "aria-invalid": error ? (true as const) : undefined,
      "aria-describedby": hasMessage ? messageId : undefined,
    },
    message: <FieldMessage id={messageId} help={help} error={error} />,
  };
}

function FieldMessage({ id, help, error }: { id: string; help?: string; error?: string }) {
  if (error) {
    return (
      <p id={id} role="alert" className="text-body-s text-danger">
        {error}
      </p>
    );
  }
  if (help) {
    return (
      <p id={id} className="text-body-s text-muted">
        {help}
      </p>
    );
  }
  return null;
}

function FieldShell({
  label,
  fieldId,
  message,
  children,
}: {
  label: string;
  fieldId: string;
  message: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={fieldId} className="text-label text-text-2">
        {label}
      </label>
      {children}
      {message}
    </div>
  );
}

type TextInputProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;

export function TextInput({ label, help, error, id, className, ...props }: TextInputProps) {
  const { fieldId, controlProps, message } = useField({ id, help, error });
  return (
    <FieldShell label={label} fieldId={fieldId} message={message}>
      <input type="text" className={cn(CONTROL, "min-h-[52px]", className)} {...controlProps} {...props} />
    </FieldShell>
  );
}

export function DateInput({ label, help, error, id, className, ...props }: TextInputProps) {
  const { fieldId, controlProps, message } = useField({ id, help, error });
  return (
    <FieldShell label={label} fieldId={fieldId} message={message}>
      <div className="relative">
        <input
          type="date"
          className={cn(
            CONTROL,
            "min-h-[52px] pr-12",
            // Native icon stays clickable but invisible, stretched over the design icon.
            "[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-3",
            "[&::-webkit-calendar-picker-indicator]:size-8 [&::-webkit-calendar-picker-indicator]:cursor-pointer",
            "[&::-webkit-calendar-picker-indicator]:opacity-0",
            className,
          )}
          {...controlProps}
          {...props}
        />
        <Calendar
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted"
        />
      </div>
    </FieldShell>
  );
}

export function ReadonlyInput({ label, help, error, id, className, ...props }: TextInputProps) {
  const { fieldId, controlProps, message } = useField({ id, help, error });
  return (
    <FieldShell label={label} fieldId={fieldId} message={message}>
      <div className="relative">
        <input
          type="text"
          readOnly
          className={cn(CONTROL, "min-h-[52px] bg-primary-soft pr-12", className)}
          {...controlProps}
          {...props}
        />
        <Lock
          aria-hidden
          data-testid="lock-icon"
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-primary"
        />
      </div>
    </FieldShell>
  );
}

export type SelectOption = { value: string; label: string };

type SelectInputProps = FieldProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
    options: readonly SelectOption[];
    placeholder?: string;
  };

export function SelectInput({
  label,
  help,
  error,
  id,
  options,
  placeholder,
  className,
  ...props
}: SelectInputProps) {
  const { fieldId, controlProps, message } = useField({ id, help, error });
  return (
    <FieldShell label={label} fieldId={fieldId} message={message}>
      <div className="relative">
        <select
          className={cn(CONTROL, "min-h-[52px] appearance-none pr-12", className)}
          {...controlProps}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-text-2"
        />
      </div>
    </FieldShell>
  );
}

type TextareaInputProps = FieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">;

export function TextareaInput({ label, help, error, id, className, ...props }: TextareaInputProps) {
  const { fieldId, controlProps, message } = useField({ id, help, error });
  return (
    <FieldShell label={label} fieldId={fieldId} message={message}>
      <textarea className={cn(CONTROL, "min-h-24 py-3", className)} {...controlProps} {...props} />
    </FieldShell>
  );
}
