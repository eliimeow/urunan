import { CreditCard, Gift, HandHeart, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DataRow } from "@/components/common/DataRow";
import { DetailDialog, Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { Donation } from "@/types";
import { CancelDonationButton } from "./CancelDonationButton";
import { DonorVisibility } from "./DonorVisibility";
import { ThankYouCardDialog } from "./ThankYouCardDialog";

/** Satu donasi milik pengguna; klik untuk info lengkapnya. */
export function DonationRow({ donation, onChanged }: { donation: Donation; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const { campaign } = donation;
  const title = campaign?.title ?? "Kampanye tidak tersedia";
  const transactionHref = `/donations/${donation.order_id}`;
  const pending = donation.status === "pending";
  const partlyRefunded = donation.status === "paid" && donation.refunded_amount > 0;

  return (
    <>
      <DataRow
        title={title}
        meta={
          <>
            <strong>{formatRupiah(donation.amount)}</strong> • {formatDateTime(donation.created_at)}
            {partlyRefunded && ` • ${formatRupiah(donation.refunded_amount)} dikembalikan`}
          </>
        }
        status={donation.status}
        onOpen={() => setOpen(true)}
      >
        {pending && (
          <>
            <Link href={transactionHref} className={buttonVariants({ size: "xs" })}>
              Selesaikan Pembayaran
            </Link>
            <CancelDonationButton donation={donation} size="xs" onSettled={onChanged} />
          </>
        )}
        {donation.status === "paid" && (
          <Button size="xs" variant="neutral" onClick={() => setCardOpen(true)}>
            <Gift aria-hidden="true" /> Lihat Thank You Card
          </Button>
        )}
      </DataRow>

      {cardOpen && <ThankYouCardDialog orderId={donation.order_id} onClose={() => setCardOpen(false)} />}

      {open && (
        <DetailDialog
          title={formatRupiah(donation.amount)}
          description={`Detail donasi #${donation.id}`}
          icon={HandHeart}
          tone="bg-main"
          status={donation.status}
          onClose={() => setOpen(false)}
          actions={
            <>
              {campaign && (
                <Link href={`/campaigns/${campaign.slug}`} className={buttonVariants({ variant: "neutral" })}>
                  Lihat Kampanye
                </Link>
              )}
              <Link href={transactionHref} className={buttonVariants()}>
                {pending ? "Selesaikan Pembayaran" : "Halaman Transaksi"}
              </Link>
            </>
          }
        >
          <Section title="Pembayaran" icon={CreditCard} tone="bg-warning">
            <InfoGrid>
              <Info label="Kampanye" wide>
                {title}
              </Info>
              <Info label="Order ID" wide>
                {donation.order_id}
              </Info>
              <Info label="Metode pembayaran">{donation.payment_type?.replace(/_/g, " ").toUpperCase() || "-"}</Info>
              <Info label="Nama ditampilkan"><DonorVisibility donation={donation} /></Info>
              <Info label="Dibuat">{formatDateTime(donation.created_at)}</Info>
              <Info label="Dibayar">{donation.paid_at ? formatDateTime(donation.paid_at) : "Belum"}</Info>
              {donation.refunded_amount > 0 && <Info label="Dikembalikan">{formatRupiah(donation.refunded_amount)}</Info>}
            </InfoGrid>
          </Section>
          <Section title="Pesan" icon={MessageSquareText} tone="bg-highlight">
            <TextBlock>{donation.message || "Tidak ada pesan."}</TextBlock>
          </Section>
        </DetailDialog>
      )}
    </>
  );
}
