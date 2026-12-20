"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Alert } from "@/components/common/Alert";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { Reveal } from "@/components/common/Reveal";
import { DonationStatusSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/features/auth/useRequireAuth";
import { DonationSummary } from "@/features/donations/components/DonationSummary";
import { PaymentHero } from "@/features/donations/components/PaymentHero";
import { PaymentInstructions } from "@/features/donations/components/PaymentInstructions";
import { ThankYouCardSection } from "@/features/donations/components/ThankYouCardSection";
import { useDonationStatus } from "@/features/donations/useDonationStatus";
import { cn } from "@/lib/utils";

export default function DonationPaymentPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { user } = useRequireAuth();
  const { donation, loading, error, justPaid, refresh } = useDonationStatus(orderId);

  // Saat cek ulang, isi lama tetap tampil dan spinner muncul di tombolnya
  if (loading && !donation) return <DonationStatusSkeleton />;

  if (!donation) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Alert tone="error">{error || "Transaksi tidak ditemukan."}</Alert>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Button onClick={refresh}>Coba lagi</Button>
          <Link href="/dashboard" className="text-sm text-link">
            Ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = donation.user_id === user?.id;
  // Statusnya selalu dari backend, bukan dari alamat kembali Midtrans
  const main =
    isOwner && donation.status === "pending" ? (
      <PaymentInstructions donation={donation} />
    ) : isOwner && donation.status === "paid" ? (
      <ThankYouCardSection orderId={donation.order_id} justPaid={justPaid} />
    ) : null;

  return (
    <div>
      <PaymentHero donation={donation} />
      <div className="relative isolate">
        <PageBackdrop />
        <div className={cn("mx-auto px-4 pt-10 pb-32", main ? "max-w-5xl" : "max-w-xl")}>
          {error && (
            <Alert tone="error" title="Gagal memeriksa status" className="mt-0 mb-6">
              {error}
            </Alert>
          )}
          <div className={cn("grid items-start gap-6", main && "lg:grid-cols-[1fr_20rem]")}>
            {main && <div className="min-w-0">{main}</div>}
            <Reveal className="min-w-0">
              <DonationSummary donation={donation} isOwner={isOwner} refreshing={loading} onRefresh={refresh} />
            </Reveal>
          </div>
        </div>
      </div>
    </div>
  );
}
