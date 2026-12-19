import type { ComponentProps, ReactNode } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** Label membungkus input, jadi klik pada label langsung memfokuskan input. */
export function Field({ label, error, className, children }: FieldProps) {
  return (
    <Label className={cn("block", className)}>
      <span className="mb-2 block">{label}</span>
      {children}
      {error && <FieldError>{error}</FieldError>}
    </Label>
  );
}

export function FieldError({ children }: { children: ReactNode }) {
  return <span className="mt-1.5 block text-xs text-red-700">{children}</span>;
}

/** Penanda kolom yang isinya tidak valid. */
export const INVALID_CLASS = "border-red-700";

interface TextFieldProps extends Omit<ComponentProps<"input">, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Kelas untuk pembungkus, misalnya lebar kolom grid. */
  wrapperClassName?: string;
}

export function TextField({ label, onChange, error, wrapperClassName, ...input }: TextFieldProps) {
  return (
    <Field label={label} error={error} className={wrapperClassName}>
      <Input
        {...input}
        aria-invalid={Boolean(error)}
        className={cn(error && INVALID_CLASS)}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function SubmitButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <div className="sm:col-span-2">
      <LoadingButton type="submit" loading={loading}>
        {children}
      </LoadingButton>
    </div>
  );
}
