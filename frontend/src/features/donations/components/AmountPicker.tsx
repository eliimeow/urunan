import { Field, INVALID_CLASS } from "@/components/common/form";
import { CoinStack } from "@/components/common/illustrations";
import { Input } from "@/components/ui/input";
import { formatNumber, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRESET_AMOUNTS = [25_000, 50_000, 100_000, 250_000];

interface AmountPickerProps {
  amount: number;
  onChange: (amount: number) => void;
  error?: string;
}

export function AmountPicker({ amount, onChange, error }: AmountPickerProps) {
  return (
    <>
      <div role="group" aria-label="Pilihan nominal" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {PRESET_AMOUNTS.map((preset, i) => {
          const selected = amount === preset;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(preset)}
              className={cn(
                "flex flex-col items-center justify-end gap-2 rounded-base border-2 border-border px-2 pt-3 pb-2.5 text-sm font-heading transition-[translate,box-shadow,background-color] hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                selected ? "bg-main shadow-shadow" : "bg-secondary-background hover:bg-background"
              )}
            >
              {/* Makin besar nominalnya, makin tinggi tumpukan koinnya */}
              <CoinStack count={i + 1} className="h-14" />
              {formatRupiah(preset)}
            </button>
          );
        })}
      </div>

      <Field label="Atau masukkan nominal lain" error={error} className="mt-5">
        <span className="relative block">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 flex w-12 items-center justify-center rounded-l-base border-2 border-border bg-warning"
          >
            Rp
          </span>
          <Input
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={Boolean(error)}
            value={amount ? formatNumber(amount) : ""}
            // Sepuluh digit cukup untuk nominal maksimal
            onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 10)))}
            placeholder="0"
            className={cn("h-12 pl-15 text-lg font-heading", error && INVALID_CLASS)}
          />
        </span>
      </Field>
    </>
  );
}
