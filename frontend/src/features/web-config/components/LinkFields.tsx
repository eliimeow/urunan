import { useId } from "react";
import { Field, TextField } from "@/components/common/form";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { LinkTarget } from "@/types";

const TARGET_LABELS: Record<LinkTarget, string> = { internal: "Halaman internal", external: "URL eksternal" };

/** Saran tujuan internal; admin tetap bisa mengetik yang lain. */
const INTERNAL_PAGES = ["/#kampanye", "/leaderboard", "/dashboard", "/terms", "/contact"];

interface LinkFieldsProps {
  target: LinkTarget;
  href: string;
  onChange: (changes: { target?: LinkTarget; href?: string }) => void;
  error?: string;
  /** Halaman tambahan yang disarankan, misalnya kampanye yang sedang dipilih. */
  suggestions?: string[];
}

/** Dua kolom tujuan tautan: jenis dan alamatnya. */
export function LinkFields({ target, href, onChange, error, suggestions = [] }: LinkFieldsProps) {
  const listId = useId();
  const internal = target === "internal";

  return (
    <>
      <OptionField label="Jenis tujuan" labels={TARGET_LABELS} value={target} onChange={(next) => onChange({ target: next })} />
      <TextField
        label="Tujuan (href)"
        list={internal ? listId : undefined}
        placeholder={internal ? "/leaderboard" : "https://contoh.id"}
        value={href}
        onChange={(next) => onChange({ href: next })}
        error={error}
        maxLength={500}
      />
      <datalist id={listId}>
        {[...INTERNAL_PAGES, ...suggestions].map((page) => (
          <option key={page} value={page} />
        ))}
      </datalist>
    </>
  );
}

interface OptionFieldProps<T extends string> {
  label: string;
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}

export function OptionField<T extends string>({ label, labels, value, onChange }: OptionFieldProps<T>) {
  return (
    <Field label={label}>
      <NativeSelect value={value} onChange={(e) => onChange(e.target.value as T)} className="w-full">
        {(Object.keys(labels) as T[]).map((option) => (
          <NativeSelectOption key={option} value={option}>
            {labels[option]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}
