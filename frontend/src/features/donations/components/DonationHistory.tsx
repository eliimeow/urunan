import Link from "next/link";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Donation } from "@/types";

export function DonationHistory({ donations }: { donations: Donation[] }) {
  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">Riwayat Donasi Saya</h2>
      {donations.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          Anda belum memiliki riwayat donasi.{" "}
          <Link href="/" className="font-semibold text-emerald-700 hover:underline">
            Jelajahi kampanye
          </Link>
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {donations.map((donation) => (
            <DonationRow key={donation.id} donation={donation} />
          ))}
        </div>
      )}
    </div>
  );
}

function DonationRow({ donation }: { donation: Donation }) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
      <div>
        <Link
          href={`/campaigns/${donation.campaign?.slug}`}
          className="text-sm font-bold text-slate-900 hover:text-emerald-700"
        >
          {donation.campaign?.title}
        </Link>
        <p className="mt-1 text-xs text-slate-500">
          Order: {donation.order_id} &bull; {formatDate(donation.created_at)}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm font-extrabold text-emerald-700">{formatRupiah(donation.amount)}</span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase text-slate-700">
          {donation.status}
        </span>
        <Link
          href={`/donations/${donation.order_id}`}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Detail
        </Link>
      </div>
    </div>
  );
}
