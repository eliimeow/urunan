import type { InputHTMLAttributes, ReactNode } from "react";

/** Gaya input bersama, dipakai juga oleh <select> dan <textarea>. */
export const inputClass = "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm";
export const compactInputClass = "w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs";

interface FieldProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function Field({ label, className, children }: FieldProps) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
      {children}
    </div>
  );
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Kelas untuk pembungkus, misalnya lebar kolom grid. */
  wrapperClassName?: string;
}

export function TextField({
  label,
  onChange,
  wrapperClassName,
  className = inputClass,
  ...input
}: TextFieldProps) {
  return (
    <Field label={label} className={wrapperClassName}>
      <input {...input} onChange={(e) => onChange(e.target.value)} className={className} />
    </Field>
  );
}

interface FileFieldProps {
  label: string;
  required?: boolean;
  onChange: (file: File | null) => void;
}

export function ImageField({ label, required, onChange }: FileFieldProps) {
  return (
    <Field label={label}>
      <input
        type="file"
        accept="image/*"
        required={required}
        onChange={(e) => onChange(e.target.files?.[0] || null)}
        className="w-full text-xs"
      />
    </Field>
  );
}

export function SubmitButton({ children }: { children: ReactNode }) {
  return (
    <div className="sm:col-span-2">
      <button
        type="submit"
        className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
      >
        {children}
      </button>
    </div>
  );
}
