import { useState } from "react";
import { ExpandableText } from "@/components/common/ExpandableText";
import { Reveal } from "@/components/common/Reveal";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card, CardContent } from "@/components/ui/card";
import { resolveAssetUrl } from "@/lib/assets";
import { formatDate } from "@/lib/format";
import type { Campaign, CampaignUpdate } from "@/types";
import { DonorList } from "./DonorList";

type ContentTab = "story" | "updates" | "donors";

/** Tab cerita, kabar terbaru, dan daftar donatur. */
export function CampaignContent({ campaign }: { campaign: Campaign }) {
  const [tab, setTab] = useState<ContentTab>("story");
  const updates = campaign.updates ?? [];

  const tabs: TabItem<ContentTab>[] = [
    { value: "story", label: "Cerita" },
    { value: "updates", label: `Kabar Terbaru (${updates.length})` },
    { value: "donors", label: `Donatur (${campaign.donors_count})` },
  ];

  return (
    <Card>
      <CardContent>
        <div className="mb-5">
          <Tabs items={tabs} value={tab} onChange={setTab} />
        </div>

        {tab === "story" && (
          <Reveal>
            <ExpandableText text={campaign.story} className="leading-relaxed" />
          </Reveal>
        )}
        {tab === "updates" && <UpdateList updates={updates} />}
        {tab === "donors" && <DonorList campaign={campaign} />}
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
          <Reveal key={update.id} from="left" className="rounded-base border-2 border-border bg-background p-4">
            <p className="text-xs">{formatDate(update.created_at)}</p>
            <h3 className="mt-1 text-lg">{update.title}</h3>
            <div className="mt-2">
              <ExpandableText text={update.content} className="text-sm" />
            </div>
            {update.image && (
              <img
                src={resolveAssetUrl(update.image) ?? ""}
                alt={update.title}
                className="mt-3 max-h-96 max-w-full rounded-base border-2 border-border object-cover"
              />
            )}
          </Reveal>
        ))
      )}
    </div>
  );
}
