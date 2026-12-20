import { SelectInput, type SelectOption } from "@/components/common/SelectInput";

export type FilterOption = SelectOption;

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

export function FilterSelect({ allLabel, options, ...select }: FilterSelectProps) {
  return <SelectInput {...select} options={[{ value: "", label: allLabel }, ...options]} className="sm:w-56" />;
}
