import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
}

/** Pilihan dari daftar nama, misalnya ROLE_LABELS; urutannya mengikuti daftar itu. */
export const labelOptions = <T extends string>(labels: Record<T, string>): SelectOption<T>[] =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

interface SelectInputProps<T extends string | number> {
  /** Nama untuk pembaca layar; tidak perlu di dalam `Field`, karena sudah punya label. */
  label?: string;
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

/** Pilihan satu nilai tanpa pencarian; untuk daftar panjang pakai `Combobox`. */
export function SelectInput<T extends string | number>({ label, options, value, onChange, disabled, className }: SelectInputProps<T>) {
  const selected = options.find((option) => option.value === value)?.label ?? "Pilih...";

  return (
    // modal={false}: gulir halaman tidak dikunci, jadi tata letak tidak bergeser saat dibuka
    <Select value={value} onValueChange={(next) => next !== null && onChange(next)} disabled={disabled} modal={false}>
      <SelectTrigger aria-label={label && `${label}: ${selected}`} className={cn("w-full", className)}>
        {selected}
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
