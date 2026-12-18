import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  /** Nama filter untuk pembaca layar. */
  label: string;
  /** Teks pilihan kosong, misalnya "Semua status". */
  allLabel: string;
  options: FilterOption[];
  /** String kosong berarti semua. */
  value: string;
  onChange: (value: string) => void;
}

export function FilterSelect({ label, allLabel, options, value, onChange }: FilterSelectProps) {
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="w-full sm:w-56">
      <NativeSelectOption value="">{allLabel}</NativeSelectOption>
      {options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
