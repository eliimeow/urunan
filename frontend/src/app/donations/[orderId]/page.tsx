"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/common/Alert";
import { Reveal } from "@/components/common/Reveal";
import { DonationStatusSkeleton } from "@/components/common/skeletons";
import { useRequireAuth } from "@/features/auth/useRequireAuth";
import { DonationStatusCard } from "@/features/donations/components/DonationStatusCard";
import { ThankYouCardSection } from "@/features/donations/components/ThankYouCardSection";
import { useDonationStatus } from "@/features/donations/useDonationStatus";

function DonationStatusContent() {
  const { orderId } = useParams<{ orderId: string }>();
  const { user } = useRequireAuth();
  const searchParams = useSearchParams();
  const { donation, loading, error, refresh } = useDonationStatus(
    orderId,
    searchParams.get("refresh") === "1"
  );

  // Saat cek ulang, kartu lama tetap tampil dan spinner muncul di tombolnya
  if (loading && !donation) {
    return <DonationStatusSkeleton />;
  }

  if (!donation) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Alert tone="error">{error || "Transaksi tidak ditemukan."}</Alert>
        <Link href="/dashboard" className="mt-4 inline-block text-sm text-link">
          &larr; Ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      {error && (
        <div className="mb-6">
          <Alert tone="error" title="Gagal memeriksa status">
            {error}
          </Alert>
        </div>
      )}
      {/* Statusnya dari backend, bukan dari alamat redirect; `user_id` karena admin juga bisa membuka halaman ini */}
      {donation.status === "paid" && donation.user_id === user?.id && <ThankYouCardSection orderId={donation.order_id} />}
      <Reveal>
        <DonationStatusCard donation={donation} refreshing={loading} onRefresh={refresh} />
      </Reveal>
    </div>
  );
}

export default function DonationStatusPage() {
  return (
    <Suspense fallback={<DonationStatusSkeleton />}>
      <DonationStatusContent />
    </Suspense>
  );
}
