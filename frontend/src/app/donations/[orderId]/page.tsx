"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DonationStatusCard } from "@/features/donations/components/DonationStatusCard";
import { useDonationStatus } from "@/features/donations/useDonationStatus";

function DonationStatusContent() {
  const { orderId } = useParams<{ orderId: string }>();
  const searchParams = useSearchParams();
  const { donation, loading, error, isLoggedIn, refresh } = useDonationStatus(
    orderId,
    searchParams.get("refresh") === "1"
  );

  if (loading) {
    return <div className="mx-auto max-w-xl px-4 py-12 text-center text-sm text-slate-500">Memuat status...</div>;
  }

  if (!isLoggedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-sm text-slate-600">Silakan masuk untuk melihat detail transaksi Anda.</p>
        <Link href="/login" className="mt-4 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
          Masuk
        </Link>
      </div>
    );
  }

  if (error || !donation) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-sm font-medium text-rose-600">{error || "Transaksi tidak ditemukan."}</p>
        <Link href="/dashboard" className="mt-4 inline-block text-sm font-semibold text-emerald-700 hover:underline">
          &larr; Ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <DonationStatusCard donation={donation} onRefresh={refresh} />
    </div>
  );
}

export default function DonationStatusPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Memuat...</div>}>
      <DonationStatusContent />
    </Suspense>
  );
}
