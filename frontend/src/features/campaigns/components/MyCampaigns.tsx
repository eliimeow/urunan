import { useState } from "react";
import type { Campaign, Category } from "@/types";
import { CreateCampaignForm } from "./CreateCampaignForm";
import { MyCampaignItem } from "./MyCampaignItem";

interface MyCampaignsProps {
  campaigns: Campaign[];
  categories: Category[];
  onChanged: () => Promise<void>;
}

export function MyCampaigns({ campaigns, categories, onChanged }: MyCampaignsProps) {
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <div className="mt-6 space-y-6">
      <CreateCampaignForm categories={categories} onCreated={onChanged} />

      <div className="space-y-4">
        {campaigns.map((campaign) => (
          <MyCampaignItem
            key={campaign.id}
            campaign={campaign}
            open={openId === campaign.id}
            onToggle={() => setOpenId(openId === campaign.id ? null : campaign.id)}
            onChanged={onChanged}
          />
        ))}
      </div>
    </div>
  );
}
