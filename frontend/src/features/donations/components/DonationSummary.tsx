import Link from "next/link";
import type { ReactNode } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { acceptsDonations } from "@/features/campaigns/utils";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { DonationDetail } from "../api";
import { paymentGuide } from "../payment-guides";
import { CancelDonationButton } from "./CancelDonationButton";
import { CopyButton } from "./CopyButton";
import { DonorVisibility } from "./DonorVisibility";
import { TierUpNotice } from "./TierUpNotice";

interface DonationSummaryProps {
  donation: DonationDetail;
  /** Admin juga bisa membuka halaman ini, tetapi tidak membayar atau membatalkannya. */
  isOwner: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}

/** Rincian donasi dan aksi yang sesuai dengan statusnya. */
export function DonationSummary({ donation, isOwner, refreshing, onRefresh }: DonationSummaryProps) {
  const { campaign, payment_instruction: instruction } = donation;
  // Metode yang sudah tidak ditawarkan lagi tidak punya panduan, jadi memakai sebutan dari Midtrans
  const method = (instruction && paymentGuide(instruction)?.method.name) ?? donation.payment_type?.replace(/_/g, " ").toUpperCase();
  const canDonateAgain = isOwner && donation.status !== "pending" && campaign && acceptsDonations(campaign);

  return (
    <Card>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl">Rincian Donasi</h2>
          <StatusBadge status={donation.status} />
        </div>
        {donation.tier_change && <TierUpNotice change={donation.tier_change} />}

        <dl className="mt-5 space-y-4 text-sm">
          <Row label="Kampanye">
            {campaign ? (
              <Link href={`/campaigns/${campaign.slug}`} className="text-link">
                {campaign.title}
              </Link>
            ) : (
              "Kampanye tidak tersedia"
            )}
          </Row>
          <Row label="Metode pembayaran">{method || "-"}</Row>
          <Row label="Tampilkan nama">
            <DonorVisibility donation={donation} />
          </Row>
          <Row label="Dibuat">{formatDateTime(donation.created_at)}</Row>
          {donation.paid_at && <Row label="Dibayar">{formatDateTime(donation.paid_at)}</Row>}
          {donation.refunded_amount > 0 && <Row label="Dikembalikan">{formatRupiah(donation.refunded_amount)}</Row>}
          <Row label="Order ID">
            <span className="flex items-center justify-between gap-2">
              <span className="min-w-0">{donation.order_id}</span>
              <CopyButton compact value={donation.order_id} label="Order ID" />
            </span>
          </Row>
        </dl>

        <div className="mt-6 flex flex-col gap-4 border-t-2 border-dashed border-border pt-5">
          {donation.status === "pending" && (
            <>
              <p className="text-sm">Status diperiksa otomatis. Halaman ini berubah sendiri begitu pembayaran diterima.</p>
              <LoadingButton loading={refreshing} onClick={onRefresh}>
                Cek Status Pembayaran
              </LoadingButton>
              {isOwner && <CancelDonationButton donation={donation} onSettled={onRefresh} />}
            </>
          )}
          {canDonateAgain && (
            <Link href={`/campaigns/${campaign.slug}/donate`} className={buttonVariants()}>
              Donasi Lagi
            </Link>
          )}
          {donation.status !== "pending" && (
            <Link href="/dashboard" className={buttonVariants({ variant: "neutral" })}>
              Lihat Riwayat Donasi
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="mt-0.5 font-heading wrap-anywhere">{children}</dd>
    </div>
  );
}
