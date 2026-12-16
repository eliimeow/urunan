import { resolveAssetUrl } from "@/lib/assets";
import type { Campaign } from "@/types";

interface CampaignHeaderProps {
  campaign: Campaign;
  onReport: () => void;
}

export function CampaignHeader({ campaign, onReport }: CampaignHeaderProps) {
  const coverUrl = resolveAssetUrl(campaign.cover_image);
  const student = campaign.user?.student_profile;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="h-64 w-full bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 sm:h-80">
        {coverUrl ? (
          <img src={coverUrl} alt={campaign.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-white">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider opacity-85">
                {campaign.category?.name}
              </p>
              <h2 className="mt-2 text-2xl font-bold">{campaign.title}</h2>
            </div>
          </div>
        )}
      </div>

      <div className="p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {campaign.category?.name}
          </span>
          {student?.verification_status === "approved" && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              Mahasiswa Terverifikasi &bull; {student.university}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 md:text-3xl">{campaign.title}</h1>
        <p className="mt-2 text-sm text-slate-600">{campaign.short_description}</p>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div>
            Penggalang dana:{" "}
            <span className="font-semibold text-slate-800">{campaign.user?.name}</span>
            {student?.major && <span> ({student.major})</span>}
          </div>
          <button onClick={onReport} className="font-semibold text-rose-600 hover:underline">
            Laporkan Kampanye
          </button>
        </div>
      </div>
    </div>
  );
}
