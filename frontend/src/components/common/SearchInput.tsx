import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface SearchInputProps {
  /** Nama kolom pencarian untuk pembaca layar. */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchInput({ label, placeholder, value, onChange }: SearchInputProps) {
  return (
    <div className="relative flex-1 sm:min-w-56">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
      <Input
        value={value}
        maxLength={100}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="pl-9"
      />
    </div>
  );
}
