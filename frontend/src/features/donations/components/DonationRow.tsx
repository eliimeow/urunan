import { CreditCard, HandHeart, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DataRow } from "@/components/common/DataRow";
import { DetailDialog, Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { Donation } from "@/types";
import { DonorVisibility } from "./DonorVisibility";

/** Satu donasi milik pengguna; klik untuk info lengkapnya. */
export function DonationRow({ donation }: { donation: Donation }) {
  const [open, setOpen] = useState(false);
  const { campaign } = donation;
  const title = campaign?.title ?? "Kampanye tidak tersedia";
  const transactionHref = `/donations/${donation.order_id}`;
  const pending = donation.status === "pending";

  return (
    <>
      <DataRow
        title={title}
        meta={
          <>
            <strong>{formatRupiah(donation.amount)}</strong> • {formatDateTime(donation.created_at)}
          </>
        }
        status={donation.status}
        onOpen={() => setOpen(true)}
      >
        {pending && (
          <Link href={transactionHref} className={buttonVariants({ size: "xs" })}>
            Selesaikan Pembayaran
          </Link>
        )}
      </DataRow>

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
