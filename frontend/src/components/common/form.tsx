import type { ComponentProps, ReactNode } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  className?: string;
  children: ReactNode;
}

/** Label membungkus input, jadi klik pada label langsung memfokuskan input. */
export function Field({ label, className, children }: FieldProps) {
  return (
    <Label className={cn("block", className)}>
      <span className="mb-2 block">{label}</span>
      {children}
    </Label>
  );
}

interface TextFieldProps extends Omit<ComponentProps<"input">, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Kelas untuk pembungkus, misalnya lebar kolom grid. */
  wrapperClassName?: string;
}

export function TextField({ label, onChange, wrapperClassName, ...input }: TextFieldProps) {
  return (
    <Field label={label} className={wrapperClassName}>
      <Input {...input} onChange={(e) => onChange(e.target.value)} />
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
      className="cursor-pointer file:mr-3 file:cursor-pointer"
    />
  );
}

interface ImageFieldProps {
  label: string;
  required?: boolean;
  onChange: (file: File | null) => void;
}

export function ImageField({ label, required, onChange }: ImageFieldProps) {
  return (
    <Field label={label}>
      <FileInput accept="image/*" required={required} onChange={onChange} />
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
