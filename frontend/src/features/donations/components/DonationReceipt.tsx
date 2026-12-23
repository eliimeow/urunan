import type { ReactNode } from "react";
import { CoinJar } from "@/components/common/illustrations";
import { Card, CardContent } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import type { PaymentMethod } from "@/lib/payment-methods";

/** Isi toples bertambah di tiap batas nominal ini. */
const JAR_STEPS = [0, 25_000, 50_000, 100_000, 250_000];

interface DonationReceiptProps {
  amount: number;
  method: PaymentMethod;
  donorName: string;
  /** Pesan gagal dan tombol bayar. */
  children: ReactNode;
}

/** Ringkasan sebelum membayar; toplesnya terisi mengikuti nominal yang dipilih. */
export function DonationReceipt({ amount, method, donorName, children }: DonationReceiptProps) {
  return (
    <Card className="gap-0 overflow-clip py-0">
      <div className="flex items-end justify-between gap-3 border-b-2 border-border bg-warning px-5 pt-5">
        <h2 className="pb-5 text-xl">Ringkasan Donasi</h2>
        <CoinJar level={JAR_STEPS.filter((step) => amount >= step).length} dropKey={amount} className="-mb-1 w-24 shrink-0" />
      </div>
      <CardContent className="py-5">
        <dl className="space-y-3 text-sm">
          <Row label="Metode">
            <span className="flex items-center justify-end gap-2">
              <img src={method.logo} alt="" className="theme-light box-content h-4 w-auto rounded-base bg-secondary-background p-1" />
              {method.name}
            </span>
          </Row>
          <Row label="Tampil sebagai">{donorName}</Row>
          <div className="border-t-2 border-dashed border-border pt-3">
            <dt>Total donasi</dt>
            <dd className="text-3xl font-heading wrap-anywhere tabular-nums">{formatRupiah(amount)}</dd>
          </div>
        </dl>
        <div className="mt-5 space-y-4">{children}</div>
      </CardContent>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0">{label}</dt>
      <dd className="min-w-0 text-right font-heading wrap-anywhere">{children}</dd>
    </div>
  );
}
