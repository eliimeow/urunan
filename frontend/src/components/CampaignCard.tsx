import Link from "next/link";
import { daysRemaining, formatRupiah, resolveAssetUrl } from "@/lib/api";
import type { Campaign } from "@/types/urunan";

export default function CampaignCard({ campaign }: { campaign: Campaign }) {
  const percent = Math.min(
    100,
    Math.round((campaign.collected_amount / Math.max(1, campaign.target_amount)) * 100)
  );
  const coverUrl = resolveAssetUrl(campaign.cover_image);
  const daysLeft = daysRemaining(campaign.deadline_at);

  return (
    <Link
      href={`/campaigns/${campaign.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative h-44 w-full bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={campaign.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-white">
            <span className="text-xs font-semibold uppercase tracking-wider opacity-85">
              {campaign.category?.name ?? "Urunan Mahasiswa"}
            </span>
            <p className="mt-1 line-clamp-2 text-sm font-medium opacity-95">
              {campaign.user?.student_profile?.university ?? "Kampus Indonesia"}
            </p>
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {campaign.category && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm">
              {campaign.category.name}
            </span>
          )}
          {campaign.is_featured && (
            <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm">
              Mendesak
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{campaign.user?.name}</span>
          {campaign.user?.student_profile?.verification_status === "approved" && (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Terverifikasi
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-emerald-700">
          {campaign.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {campaign.short_description}
        </p>

        <div className="mt-auto pt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-end justify-between">
            <div>
              <p className="text-[11px] text-slate-500">Terkumpul</p>
              <p className="text-sm font-bold text-emerald-700">
                {formatRupiah(campaign.collected_amount)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500">
                {campaign.donors_count} donatur
              </p>
              <p className="text-xs font-semibold text-slate-700">
                {daysLeft > 0 ? `${daysLeft} hari lagi` : "Berakhir"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
