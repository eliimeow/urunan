import { Info } from "lucide-react";
import { FormEvent, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { Field } from "@/components/common/form";
import { Hint } from "@/components/common/Hint";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { useDonate } from "../useDonate";

/** Harus sama dengan MIN_AMOUNT di StoreDonationRequest (backend). */
const MIN_AMOUNT = 5000;
const PRESET_AMOUNTS = [25000, 50000, 100000, 250000];
const PAYMENT_METHODS = ["QRIS", "BCA", "BNI", "BRI", "OVO", "DANA"];

export function DonationForm({ campaign }: { campaign: Campaign }) {
  const { submit, donating, error, setError, isLoggedIn, authLoading } = useDonate(campaign);
  const [amount, setAmount] = useState(50000);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState("");
  const belowMinimum = amount < MIN_AMOUNT;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submit({ amount, is_anonymous: isAnonymous, message: message.trim() || null });
  }

  function submitLabel() {
    if (!isLoggedIn) return "Masuk untuk Donasi";
    return donating ? "Menyiapkan Midtrans..." : `Donasi ${formatRupiah(amount)}`;
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5 border-t-2 border-border pt-5">
      <div>
        <p className="mb-2 text-sm font-heading">
          Pilih Nominal Donasi
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PRESET_AMOUNTS.map((preset) => (
            <Button
              key={preset}
              variant="noShadow"
              aria-pressed={amount === preset}
              onClick={() => setAmount(preset)}
              className={cn(amount !== preset && "bg-secondary-background hover:bg-background")}
            >
              {formatRupiah(preset)}
            </Button>
          ))}
        </div>
        <label htmlFor="donation-custom-amount" className="mt-4 mb-2 block text-sm font-heading">
          Atau masukkan nominal lain (Rp)
        </label>
        <Input
          id="donation-custom-amount"
          type="number"
          min={MIN_AMOUNT}
          step={1}
          required
          aria-describedby="donation-amount-hint"
          aria-invalid={belowMinimum}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
        />
        <p
          id="donation-amount-hint"
          className={cn("mt-2 text-xs", belowMinimum && "font-heading text-red-700")}
        >
          Minimal donasi {formatRupiah(MIN_AMOUNT)}
        </p>
      </div>

      <Field label="Doa / Pesan Dukungan (opsional)">
        <Textarea
          rows={2}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Semoga lekas membaik dan lancar kuliahnya..."
        />
      </Field>

      <div className="flex items-center gap-2">
        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <Checkbox checked={isAnonymous} onCheckedChange={setIsAnonymous} />
          Sembunyikan nama saya (tampil sebagai Hamba Allah)
        </label>
        <Hint label="Donasi anonim tidak dihitung di leaderboard">
          <button type="button" aria-label="Info donasi anonim" className="shrink-0">
            <Info className="size-4" />
          </button>
        </Hint>
      </div>

      {!authLoading && !isLoggedIn && (
        <Alert tone="warning" title="Anda belum masuk">
          Masuk dulu untuk berdonasi. Anda akan kembali ke halaman ini setelahnya.
        </Alert>
      )}
      {error && (
        <Alert tone="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      <LoadingButton
        type="submit"
        size="lg"
        loading={donating}
        disabled={campaign.status !== "active" || belowMinimum}
        className="w-full"
      >
        {submitLabel()}
      </LoadingButton>

      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        {PAYMENT_METHODS.map((name) => (
          <img
            key={name}
            src={`/images/payment/${name.toLowerCase()}.svg`}
            alt={name}
            className="h-4"
          />
        ))}
      </div>
    </form>
  );
}
