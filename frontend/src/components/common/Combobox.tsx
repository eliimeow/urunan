import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxProps {
  /** Nama filter untuk pembaca layar. */
  label: string;
  options: ComboboxOption[];
  /** String kosong berarti semua. */
  value: string;
  onChange: (value: string) => void;
  /** Teks pilihan kosong, misalnya "Semua aksi". */
  allLabel: string;
  searchPlaceholder: string;
  className?: string;
}

/** Combobox dari neobrutalism-components (Popover + Command) untuk filter dengan pencarian. */
export function Combobox({ label, options, value, onChange, allLabel, searchPlaceholder, className }: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  function select(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="noShadow"
            role="combobox"
            aria-expanded={open}
            aria-label={`${label}: ${selected?.label ?? allLabel}`}
            className={cn("w-full justify-between bg-secondary-background px-3", className)}
          />
        }
      >
        <span className="truncate">{selected?.label ?? allLabel}</span>
        <ChevronsUpDown />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) min-w-56 border-0! p-0 font-base">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>Tidak ditemukan.</CommandEmpty>
            <CommandGroup>
              <CommandItem value={allLabel} onSelect={() => select("")}>
                <Check className={cn(value !== "" && "opacity-0")} />
                {allLabel}
              </CommandItem>
              {options.map((option) => (
                <CommandItem key={option.value} value={option.value} keywords={[option.label]} onSelect={() => select(option.value)}>
                  <Check className={cn(value !== option.value && "opacity-0")} />
                  <span className="min-w-0 break-words">{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
