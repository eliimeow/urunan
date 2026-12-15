"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch, formatDate, formatRupiah } from "@/lib/api";
import type { Donation } from "@/types/urunan";

function DonationStatusContent() {
  const params = useParams<{ orderId: string }>();
  const searchParams = useSearchParams();
  const { token, loading: authLoading } = useAuth();

  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDonation = useCallback(
    async (refresh = false) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<{ donation: Donation }>(
          `/api/donations/${params.orderId}${refresh ? "?refresh=1" : ""}`,
          { token }
        );
        setDonation(res.donation);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat status donasi.");
      } finally {
        setLoading(false);
      }
    },
    [params.orderId, token]
  );

  useEffect(() => {
    if (!authLoading && token) {
      fetchDonation(searchParams.get("refresh") === "1");
    } else if (!authLoading && !token) {
      setLoading(false);
    }
  }, [authLoading, token, fetchDonation, searchParams]);

  if (loading || authLoading) {
    return <div className="mx-auto max-w-xl px-4 py-12 text-center text-sm text-slate-500">Memuat status...</div>;
  }

  if (!token) {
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

  const badgeMap: Record<Donation["status"], string> = {
    paid: "bg-emerald-100 text-emerald-800",
    pending: "bg-amber-100 text-amber-800",
    failed: "bg-rose-100 text-rose-800",
    expired: "bg-slate-200 text-slate-700",
    cancelled: "bg-slate-200 text-slate-700",
    refunded: "bg-purple-100 text-purple-800",
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Order ID: {donation.order_id}</span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${badgeMap[donation.status]}`}>
            {donation.status}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          {formatRupiah(donation.amount)}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Untuk kampanye:{" "}
          <Link href={`/campaigns/${donation.campaign?.slug}`} className="font-semibold text-emerald-700 hover:underline">
            {donation.campaign?.title}
          </Link>
        </p>

        <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Metode Pembayaran</span>
            <span className="font-semibold uppercase text-slate-800">{donation.payment_type || "-"}</span>
          </div>
          <div className="flex justify-between">
            <span>Tampilkan Nama</span>
            <span className="font-semibold text-slate-800">
              {donation.is_anonymous ? "Anonim (Hamba Allah)" : "Tampil Publik"}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Waktu Dibayar</span>
            <span className="font-semibold text-slate-800">{formatDate(donation.paid_at)}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {donation.status === "pending" && (
            <>
              <button
                onClick={() => fetchDonation(true)}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Cek Status Pembayaran
              </button>
              {donation.snap_redirect_url && (
                <a
                  href={donation.snap_redirect_url}
                  className="rounded-xl border border-emerald-600 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  Lanjutkan Bayar
                </a>
              )}
            </>
          )}
          <Link
            href="/dashboard"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Lihat Riwayat Donasi
          </Link>
        </div>
      </div>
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
