import { useEffect, useState } from "react";
import type { Campaign, PublicDonation } from "@/types";
import { getCampaign } from "./api";

export function useCampaignDetail(slug: string) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [recentDonations, setRecentDonations] = useState<PublicDonation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCampaign(slug)
      .then((data) => {
        setCampaign(data.campaign);
        setRecentDonations(data.recent_donations);
      })
      .catch(() => setCampaign(null))
      .finally(() => setLoading(false));
  }, [slug]);

  return { campaign, recentDonations, loading };
}
