import { useCallback } from "react";
import { useLoad } from "@/hooks/useLoad";
import { getCampaign } from "./api";

export function useCampaignDetail(slug: string) {
  const fetchCampaign = useCallback(() => getCampaign(slug), [slug]);
  const { data, loading, error, reload } = useLoad(fetchCampaign);

  return {
    campaign: data?.campaign ?? null,
    engagement: data?.engagement ?? null,
    loading,
    error,
    reload,
  };
}
