import { Info, ShieldCheck } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "@/components/common/Alert";
import { Field } from "@/components/common/form";
import { Hint } from "@/components/common/Hint";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Reveal } from "@/components/common/Reveal";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/payment-methods";
import { cn } from "@/lib/utils";
import type { Campaign, User } from "@/types";
import { useDonate } from "../useDonate";
import { AmountPicker } from "./AmountPicker";
import { DonationReceipt } from "./DonationReceipt";
import { PaymentMethodPicker } from "./PaymentMethodPicker";

/** Harus sama dengan batas di StoreDonationRequest (backend). */
const MIN_AMOUNT = 5_000;
const MAX_AMOUNT = 1_000_000_000;

function amountProblem(amount: number): string | undefined {
  if (amount < MIN_AMOUNT) return `Minimal donasi ${formatRupiah(MIN_AMOUNT)}.`;
  if (amount > MAX_AMOUNT) return `Maksimal donasi ${formatRupiah(MAX_AMOUNT)}.`;
  return undefined;
}

interface DonationFormProps {
  campaign: Campaign;
  user: User;
  /** Ternyata masih ada donasi lain yang menunggu pembayaran, misalnya dibuat di tab lain. */
  onBlocked: () => void;
}

export function DonationForm({ campaign, user, onBlocked }: DonationFormProps) {
  const { submit, donating, error, setError } = useDonate(campaign, onBlocked);
  const [amount, setAmount] = useState(50_000);
  const [method, setMethod] = useState(PAYMENT_METHODS[0]);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState("");
  const amountError = amountProblem(amount);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (amountError) return;
    submit({ amount, payment_method: method.id, is_anonymous: isAnonymous, message: message.trim() || null });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-6">
        <Step number={1} title="Pilih Nominal" tone="bg-main">
          <AmountPicker amount={amount} onChange={setAmount} error={amountError} />
        </Step>

        <Step number={2} title="Pilih Metode Pembayaran" tone="bg-info">
          <PaymentMethodPicker value={method} onChange={setMethod} />
        </Step>

        <Step number={3} title="Tulis Dukungan" tone="bg-highlight">
          <Field label="Doa / Pesan Dukungan (opsional)">
            <Textarea
              rows={3}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Semoga lekas membaik dan lancar kuliahnya..."
            />
          </Field>
          <div className="mt-4 flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <Checkbox checked={isAnonymous} onCheckedChange={setIsAnonymous} />
              Sembunyikan nama saya (tampil sebagai Orang Baik)
            </label>
            <Hint label="Donasi anonim tidak dihitung di leaderboard">
              <button type="button" aria-label="Info donasi anonim" className="shrink-0">
                <Info className="size-4" />
              </button>
            </Hint>
          </div>
        </Step>
      </div>

      <Reveal from="right" className="min-w-0">
        <div className="lg:sticky lg:top-23">
          <DonationReceipt amount={amount} method={method} donorName={isAnonymous || user.hide_name ? "Orang Baik" : user.name}>
            {error && (
              <Alert tone="error" onDismiss={() => setError(null)} className="mt-0">
                {error}
              </Alert>
            )}
            <LoadingButton type="submit" size="lg" loading={donating} disabled={Boolean(amountError)} className="w-full">
              {donating ? "Menyiapkan pembayaran..." : "Donasi Sekarang"}
            </LoadingButton>
            <p className="flex items-center justify-center gap-2 text-xs">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" /> Pembayaran aman via Midtrans
            </p>
          </DonationReceipt>
        </div>
      </Reveal>
    </form>
  );
}

interface StepProps {
  number: number;
  title: string;
  /** Warna latar nomornya. */
  tone: string;
  children: ReactNode;
}

function Step({ number, title, tone, children }: StepProps) {
  return (
    <Reveal from="left">
      <Card>
        <CardContent>
          <div className="mb-5 flex items-center gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-10 shrink-0 -rotate-6 items-center justify-center rounded-base border-2 border-border text-lg font-heading shadow-shadow",
                tone
              )}
            >
              {number}
            </span>
            <h2 className="text-xl">{title}</h2>
          </div>
          {children}
        </CardContent>
      </Card>
    </Reveal>
  );
}
