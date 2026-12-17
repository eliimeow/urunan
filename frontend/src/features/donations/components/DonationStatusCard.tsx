import Link from "next/link";
import type { ReactNode } from "react";
import { Hint } from "@/components/common/Hint";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Donation } from "@/types";

interface DonationStatusCardProps {
  donation: Donation;
  refreshing: boolean;
  onRefresh: () => void;
}

export function DonationStatusCard({ donation, refreshing, onRefresh }: DonationStatusCardProps) {
  return (
    <Card>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">Order ID: {donation.order_id}</span>
          <StatusBadge status={donation.status} />
        </div>

        <h1 className="mt-4 text-4xl">{formatRupiah(donation.amount)}</h1>
        <p className="mt-2 text-sm">
          Untuk kampanye:{" "}
          <Link href={`/campaigns/${donation.campaign?.slug}`} className="text-link">
            {donation.campaign?.title}
          </Link>
        </p>

        <div className="mt-5 space-y-2 rounded-base border-2 border-border bg-background p-4 text-sm">
          <DetailRow label="Metode Pembayaran" valueClassName="uppercase">
            {donation.payment_type || "-"}
          </DetailRow>
          <DetailRow label="Tampilkan Nama">
            {donation.is_anonymous ? "Anonim (Hamba Allah)" : "Tampil Publik"}
          </DetailRow>
          <DetailRow label="Waktu Dibayar">{formatDate(donation.paid_at)}</DetailRow>
        </div>

        <div className="mt-6 flex flex-wrap gap-4">
          {donation.status === "pending" && (
            <>
              <Hint label="Tanyakan status terbaru ke Midtrans">
                <LoadingButton loading={refreshing} onClick={onRefresh}>
                  Cek Status Pembayaran
                </LoadingButton>
              </Hint>
              {donation.snap_redirect_url && (
                <a href={donation.snap_redirect_url} className={cn(buttonVariants(), "bg-warning")}>
                  Lanjutkan Bayar
                </a>
              )}
            </>
          )}
          <Link href="/dashboard" className={buttonVariants({ variant: "neutral" })}>
            Lihat Riwayat Donasi
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

interface DetailRowProps {
  label: string;
  valueClassName?: string;
  children: ReactNode;
}

function DetailRow({ label, valueClassName, children }: DetailRowProps) {
  return (
    <div className="flex justify-between gap-3">
      <span>{label}</span>
      <span className={cn("text-right font-heading", valueClassName)}>{children}</span>
    </div>
  );
}
