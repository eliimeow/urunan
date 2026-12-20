import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { Donation } from "@/types";
import { CancelDonationButton } from "./CancelDonationButton";

/** Pengganti form donasi selama masih ada donasi yang belum dibayar. */
export function PendingDonationNotice({ donation, onSettled }: { donation: Donation; onSettled: () => void }) {
  return (
    <Reveal className="mx-auto max-w-2xl">
      <Card>
        <CardContent>
          <h2 className="text-2xl">Selesaikan donasi sebelumnya dulu</h2>
          <p className="mt-2">
            Anda masih punya donasi yang menunggu pembayaran. Bayar atau batalkan donasi itu untuk bisa berdonasi lagi.
          </p>

          <div className="mt-5 rounded-base border-2 border-border bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-2xl font-heading">{formatRupiah(donation.amount)}</strong>
              <StatusBadge status={donation.status} />
            </div>
            <p className="mt-2 font-heading wrap-anywhere">{donation.campaign?.title ?? "Kampanye tidak tersedia"}</p>
            <p className="mt-1 text-sm">Dibuat {formatDateTime(donation.created_at)}</p>
          </div>

          <div className="mt-6 flex flex-wrap gap-4">
            <Link href={`/donations/${donation.order_id}`} className={buttonVariants()}>
              Selesaikan Pembayaran
            </Link>
            <CancelDonationButton donation={donation} onSettled={onSettled} />
          </div>
        </CardContent>
      </Card>
    </Reveal>
  );
}
