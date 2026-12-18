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
  /** Mode filter: menambah pilihan kosong dengan teks ini, dan nama bank tidak bisa diketik bebas. */
  allLabel?: string;
  /** Bank yang ada di data; yang tidak ada di daftar tampil di grup "Bank Lain". */
  usedBanks?: string[];
}

const LISTED_BANKS = new Set(BANK_GROUPS.flatMap((group) => group.banks));

/** Pilihan bank dengan pencarian. Bank di luar daftar bisa dipakai dengan mengetik namanya. */
export function BankCombobox({ value, onChange, invalid, allLabel, usedBanks = [] }: BankComboboxProps) {
  const otherBanks = usedBanks.filter((bank) => !LISTED_BANKS.has(bank));
  const groups = otherBanks.length > 0 ? [...BANK_GROUPS, { label: "Bank Lain", banks: otherBanks }] : BANK_GROUPS;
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
            aria-label={allLabel && `Filter bank: ${value || allLabel}`}
            className={cn("w-full justify-between bg-secondary-background px-3", invalid && INVALID_CLASS)}
          />
        }
      >
        <span className={cn("truncate", !value && !allLabel && "opacity-50")}>{value || allLabel || "Pilih bank..."}</span>
        <ChevronsUpDown />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) min-w-56 border-0! p-0 font-base">
        <Command>
          <CommandInput
            placeholder="Cari bank..."
            maxLength={60}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {allLabel ? (
              <CommandEmpty>Bank tidak ditemukan.</CommandEmpty>
            ) : (
              <CommandEmpty className="p-2">
                <Button variant="neutral" size="sm" onClick={() => select(search.trim())} className="max-w-full">
                  <span className="truncate">Gunakan &ldquo;{search.trim()}&rdquo;</span>
                </Button>
              </CommandEmpty>
            )}
            {allLabel && (
              <CommandGroup>
                <CommandItem value={allLabel} onSelect={() => select("")}>
                  <Check className={cn(value !== "" && "opacity-0")} />
                  {allLabel}
                </CommandItem>
              </CommandGroup>
            )}
            {groups.map((group) => (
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
