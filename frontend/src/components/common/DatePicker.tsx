"use client";

import { format } from "date-fns";
import { id } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import { useState } from "react";
import { id as dayPickerId } from "react-day-picker/locale";
import { Field } from "@/components/common/form";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** Tanggal lokal sebagai "YYYY-MM-DD" (tanpa geser zona waktu seperti toISOString). */
const toIsoDate = (date: Date): string => format(date, "yyyy-MM-dd");

function fromIsoDate(value: string): Date | undefined {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : undefined;
}

interface DatePickerProps {
  label: string;
  /** Tanggal terpilih sebagai "YYYY-MM-DD"; string kosong bila belum dipilih. */
  value: string;
  onChange: (value: string) => void;
  /** Tanggal paling awal yang boleh dipilih. */
  minDate?: Date;
  /** Tanggal paling akhir yang boleh dipilih. */
  maxDate?: Date;
  error?: string;
  placeholder?: string;
  wrapperClassName?: string;
}

/**
 * Date Picker dari neobrutalism-components: Popover + Calendar.
 * Pola yang sama dengan contoh resminya, ditambah label, batas tanggal, dan pesan error.
 */
export function DatePicker({
  label,
  value,
  onChange,
  minDate,
  maxDate,
  error,
  placeholder = "Pilih tanggal",
  wrapperClassName,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const date = fromIsoDate(value);

  return (
    <Field label={label} error={error} className={wrapperClassName}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="noShadow"
              aria-invalid={Boolean(error)}
              className={cn("w-full justify-start text-left font-base", error && "border-invalid")}
            />
          }
        >
          <CalendarIcon />
          {date ? format(date, "PPPP", { locale: id }) : <span>{placeholder}</span>}
        </PopoverTrigger>
        <PopoverContent className="w-auto border-0! p-0" align="start">
          <Calendar
            mode="single"
            locale={dayPickerId}
            weekStartsOn={1}
            selected={date}
            defaultMonth={date ?? minDate}
            disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
            onSelect={(selected) => {
              if (!selected) return;
              onChange(toIsoDate(selected));
              setOpen(false);
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    </Field>
  );
}
