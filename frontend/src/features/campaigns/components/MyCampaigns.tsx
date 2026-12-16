import { useState } from "react";
import type { RunAction } from "@/hooks/useActionFeedback";
import type { Campaign, Category } from "@/types";
import { CreateCampaignForm } from "./CreateCampaignForm";
import { MyCampaignItem } from "./MyCampaignItem";

interface MyCampaignsProps {
  campaigns: Campaign[];
  categories: Category[];
  run: RunAction;
  onChanged: () => Promise<void>;
}

export function MyCampaigns({ campaigns, categories, run, onChanged }: MyCampaignsProps) {
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <div className="mt-6 space-y-6">
      <CreateCampaignForm categories={categories} run={run} onCreated={onChanged} />

      <div className="space-y-4">
        {campaigns.map((campaign) => (
          <MyCampaignItem
            key={campaign.id}
            campaign={campaign}
            open={openId === campaign.id}
            onToggle={() => setOpenId(openId === campaign.id ? null : campaign.id)}
            run={run}
            onChanged={onChanged}
          />
        ))}
      </div>
    </div>
  );
}
