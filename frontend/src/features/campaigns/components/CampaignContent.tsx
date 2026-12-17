import { useState } from "react";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card, CardContent } from "@/components/ui/card";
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
    <Card className="mt-6">
      <CardContent>
        <div className="mb-5">
          <Tabs items={tabs} value={tab} onChange={setTab} />
        </div>

        {tab === "story" && (
          <div className="leading-relaxed whitespace-pre-line">
            {campaign.story}
          </div>
        )}
        {tab === "updates" && <UpdateList updates={updates} />}
        {tab === "donors" && <DonorList donations={recentDonations} />}
      </CardContent>
    </Card>
  );
}

function UpdateList({ updates }: { updates: CampaignUpdate[] }) {
  return (
    <div className="space-y-4">
      {updates.length === 0 ? (
        <p className="text-sm">Belum ada kabar terbaru dari penggalang dana.</p>
      ) : (
        updates.map((update) => (
          <div key={update.id} className="rounded-base border-2 border-border bg-background p-4">
            <p className="text-xs">{formatDate(update.created_at)}</p>
            <h3 className="mt-1 text-lg">{update.title}</h3>
            <p className="mt-2 text-sm whitespace-pre-line">{update.content}</p>
            {update.image && (
              <img
                src={resolveAssetUrl(update.image) ?? ""}
                alt={update.title}
                className="mt-3 max-h-64 rounded-base border-2 border-border object-cover"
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
        <p className="text-sm">Jadilah donatur pertama untuk kampanye ini!</p>
      ) : (
        donations.map((donation) => (
          <div
            key={donation.id}
            className="flex items-start justify-between gap-3 rounded-base border-2 border-border bg-background p-4"
          >
            <div>
              <p className="font-heading">{donation.donor_name}</p>
              {donation.message && (
                <p className="mt-1 text-sm">&ldquo;{donation.message}&rdquo;</p>
              )}
              <p className="mt-1 text-xs">{formatDate(donation.paid_at)}</p>
            </div>
            <span className="font-heading whitespace-nowrap">{formatRupiah(donation.amount)}</span>
          </div>
        ))
      )}
    </div>
  );
}
