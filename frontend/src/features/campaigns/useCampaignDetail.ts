import { useEffect, useState } from "react";
import type { Campaign, CampaignEngagement } from "@/types";
import { getCampaign } from "./api";

export function useCampaignDetail(slug: string) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [engagement, setEngagement] = useState<CampaignEngagement | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCampaign(slug)
      .then((data) => {
        setCampaign(data.campaign);
        setEngagement(data.engagement);
      })
      .catch(() => setCampaign(null))
      .finally(() => setLoading(false));
  }, [slug]);

  return { campaign, engagement, loading };
}
