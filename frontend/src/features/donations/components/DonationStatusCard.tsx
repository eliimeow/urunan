import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Donation } from "@/types";

const STATUS_STYLES: Record<Donation["status"], string> = {
  paid: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  failed: "bg-rose-100 text-rose-800",
  expired: "bg-slate-200 text-slate-700",
  cancelled: "bg-slate-200 text-slate-700",
  refunded: "bg-purple-100 text-purple-800",
};

interface DonationStatusCardProps {
  donation: Donation;
  onRefresh: () => void;
}

export function DonationStatusCard({ donation, onRefresh }: DonationStatusCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">Order ID: {donation.order_id}</span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${STATUS_STYLES[donation.status]}`}
        >
          {donation.status}
        </span>
      </div>

      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{formatRupiah(donation.amount)}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Untuk kampanye:{" "}
        <Link
          href={`/campaigns/${donation.campaign?.slug}`}
          className="font-semibold text-emerald-700 hover:underline"
        >
          {donation.campaign?.title}
        </Link>
      </p>

      <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
        <DetailRow label="Metode Pembayaran" valueClassName="uppercase">
          {donation.payment_type || "-"}
        </DetailRow>
        <DetailRow label="Tampilkan Nama">
          {donation.is_anonymous ? "Anonim (Hamba Allah)" : "Tampil Publik"}
        </DetailRow>
        <DetailRow label="Waktu Dibayar">{formatDate(donation.paid_at)}</DetailRow>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {donation.status === "pending" && (
          <>
            <button
              onClick={onRefresh}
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
  );
}

interface DetailRowProps {
  label: string;
  valueClassName?: string;
  children: ReactNode;
}

function DetailRow({ label, valueClassName = "", children }: DetailRowProps) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span className={`font-semibold text-slate-800 ${valueClassName}`}>{children}</span>
    </div>
  );
}
