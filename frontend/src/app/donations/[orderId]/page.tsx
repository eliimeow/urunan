"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/common/Alert";
import { Reveal } from "@/components/common/Reveal";
import { DonationStatusSkeleton } from "@/components/common/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { DonationStatusCard } from "@/features/donations/components/DonationStatusCard";
import { useDonationStatus } from "@/features/donations/useDonationStatus";

function DonationStatusContent() {
  const { orderId } = useParams<{ orderId: string }>();
  const searchParams = useSearchParams();
  const { donation, loading, error, isLoggedIn, refresh } = useDonationStatus(
    orderId,
    searchParams.get("refresh") === "1"
  );

  // Saat cek ulang, kartu lama tetap tampil dan spinner muncul di tombolnya
  if (loading && !donation) {
    return <DonationStatusSkeleton />;
  }

  if (!isLoggedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-sm">Silakan masuk untuk melihat detail transaksi Anda.</p>
        <Link href="/login" className={buttonVariants({ className: "mt-4" })}>
          Masuk
        </Link>
      </div>
    );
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
