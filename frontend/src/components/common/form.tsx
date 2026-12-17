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
      {error && <span className="mt-1.5 block text-xs text-red-700">{error}</span>}
    </Label>
  );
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

interface FileInputProps extends Omit<ComponentProps<"input">, "onChange" | "type"> {
  onChange: (file: File | null) => void;
}

export function FileInput({ onChange, ...input }: FileInputProps) {
  return (
    <Input
      {...input}
      type="file"
      onChange={(e) => onChange(e.target.files?.[0] || null)}
      className={cn(
        "cursor-pointer file:mr-3 file:cursor-pointer",
        input["aria-invalid"] && INVALID_CLASS
      )}
    />
  );
}

interface ImageFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  onChange: (file: File | null) => void;
}

export function ImageField({ label, required, error, onChange }: ImageFieldProps) {
  return (
    <Field label={label} error={error}>
      <FileInput accept="image/*" required={required} aria-invalid={Boolean(error)} onChange={onChange} />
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
