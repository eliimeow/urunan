import Link from "next/link";
import type { ReactNode } from "react";
import { Alert } from "@/components/common/Alert";
import { Hint } from "@/components/common/Hint";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Reveal } from "@/components/common/Reveal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/features/auth/AuthProvider";
import { formatDate, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Donation } from "@/types";
import type { DonationDetail } from "../api";
import { CancelDonationButton } from "./CancelDonationButton";
import { DonorVisibility } from "./DonorVisibility";
import { TierUpNotice } from "./TierUpNotice";

const STATUS_ALERTS: Record<
  Donation["status"],
  { tone: "success" | "info" | "warning" | "error"; title: string; message: string }
> = {
  paid: { tone: "success", title: "Donasi berhasil", message: "Terima kasih atas donasi Anda!" },
  pending: { tone: "warning", title: "Menunggu pembayaran", message: "Selesaikan pembayaran agar donasi tercatat." },
  failed: { tone: "error", title: "Pembayaran gagal", message: "Donasi ini tidak tercatat. Silakan coba donasi lagi." },
  expired: { tone: "error", title: "Pembayaran kedaluwarsa", message: "Batas waktunya sudah lewat. Silakan donasi ulang." },
  cancelled: { tone: "error", title: "Pembayaran dibatalkan", message: "Donasi ini tidak diproses." },
  refunded: { tone: "info", title: "Dana dikembalikan", message: "Donasi ini sudah direfund." },
};

interface DonationStatusCardProps {
  donation: DonationDetail;
  refreshing: boolean;
  onRefresh: () => void;
}

export function DonationStatusCard({ donation, refreshing, onRefresh }: DonationStatusCardProps) {
  const { user } = useAuth();
  const statusAlert = STATUS_ALERTS[donation.status];

  return (
    <Card>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">Order ID: {donation.order_id}</span>
          <StatusBadge status={donation.status} />
        </div>

        <Alert key={donation.status} tone={statusAlert.tone} title={statusAlert.title}>
          {statusAlert.message}
        </Alert>
        {donation.tier_change && <TierUpNotice change={donation.tier_change} />}

        <Reveal as="h1" from="scale" className="mt-4 origin-left text-4xl">
          {formatRupiah(donation.amount)}
        </Reveal>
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
            <DonorVisibility donation={donation} />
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
              {donation.user_id === user?.id && <CancelDonationButton donation={donation} onSettled={onRefresh} />}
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
