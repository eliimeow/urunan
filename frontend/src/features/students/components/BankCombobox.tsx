import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { INVALID_CLASS } from "@/components/common/form";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { BANK_GROUPS } from "../banks";

interface BankComboboxProps {
  value: string;
  onChange: (bank: string) => void;
  invalid?: boolean;
}

/** Pilihan bank dengan pencarian. Bank di luar daftar bisa dipakai dengan mengetik namanya. */
export function BankCombobox({ value, onChange, invalid }: BankComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) setSearch("");
  }

  function select(bank: string) {
    onChange(bank);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            variant="noShadow"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid}
            className={cn("w-full justify-between bg-secondary-background px-3", invalid && INVALID_CLASS)}
          />
        }
      >
        <span className={cn("truncate", !value && "opacity-50")}>{value || "Pilih bank..."}</span>
        <ChevronsUpDown />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) border-0! p-0 font-base">
        <Command>
          <CommandInput
            placeholder="Cari bank..."
            maxLength={60}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty className="p-2">
              <Button variant="neutral" size="sm" onClick={() => select(search.trim())} className="max-w-full">
                <span className="truncate">Gunakan &ldquo;{search.trim()}&rdquo;</span>
              </Button>
            </CommandEmpty>
            {BANK_GROUPS.map((group) => (
              <CommandGroup key={group.label} heading={group.label}>
                {group.banks.map((bank) => (
                  <CommandItem key={bank} value={bank} onSelect={() => select(bank)}>
                    <Check className={cn(value !== bank && "opacity-0")} />
                    {bank}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
