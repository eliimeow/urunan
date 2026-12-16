import { useState } from "react";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { resolveAssetUrl } from "@/lib/assets";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Campaign, CampaignUpdate, PublicDonation } from "@/types";

type ContentTab = "story" | "updates" | "donors";

interface CampaignContentProps {
  campaign: Campaign;
  recentDonations: PublicDonation[];
}

/** Tab cerita, kabar terbaru, dan daftar donatur. */
export function CampaignContent({ campaign, recentDonations }: CampaignContentProps) {
  const [tab, setTab] = useState<ContentTab>("story");
  const updates = campaign.updates ?? [];

  const tabs: TabItem<ContentTab>[] = [
    { value: "story", label: "Cerita" },
    { value: "updates", label: `Kabar Terbaru (${updates.length})` },
    { value: "donors", label: `Donatur (${campaign.donors_count})` },
  ];

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex gap-2 border-b border-slate-200 pb-3">
        <Tabs items={tabs} value={tab} onChange={setTab} variant="content" />
      </div>

      {tab === "story" && (
        <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {campaign.story}
        </div>
      )}
      {tab === "updates" && <UpdateList updates={updates} />}
      {tab === "donors" && <DonorList donations={recentDonations} />}
    </div>
  );
}

function UpdateList({ updates }: { updates: CampaignUpdate[] }) {
  return (
    <div className="space-y-4">
      {updates.length === 0 ? (
        <p className="text-sm text-slate-500">Belum ada kabar terbaru dari penggalang dana.</p>
      ) : (
        updates.map((update) => (
          <div key={update.id} className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-slate-400">{formatDate(update.created_at)}</p>
            <h3 className="mt-1 text-base font-bold text-slate-900">{update.title}</h3>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{update.content}</p>
            {update.image && (
              <img
                src={resolveAssetUrl(update.image) ?? ""}
                alt={update.title}
                className="mt-3 max-h-64 rounded-xl object-cover"
              />
            )}
          </div>
        ))
      )}
    </div>
  );
}

function DonorList({ donations }: { donations: PublicDonation[] }) {
  return (
    <div className="space-y-3">
      {donations.length === 0 ? (
        <p className="text-sm text-slate-500">Jadilah donatur pertama untuk kampanye ini!</p>
      ) : (
        donations.map((donation) => (
          <div
            key={donation.id}
            className="flex items-start justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
          >
            <div>
              <p className="text-sm font-bold text-slate-900">{donation.donor_name}</p>
              {donation.message && (
                <p className="mt-1 text-xs text-slate-600">&ldquo;{donation.message}&rdquo;</p>
              )}
              <p className="mt-1 text-[11px] text-slate-400">{formatDate(donation.paid_at)}</p>
            </div>
            <span className="text-sm font-bold text-emerald-700">{formatRupiah(donation.amount)}</span>
          </div>
        ))
      )}
    </div>
  );
}
