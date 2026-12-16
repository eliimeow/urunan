import { useEffect, useState } from "react";
import type { Campaign, Category } from "@/types";
import { getCampaigns, getCategories } from "./api";

/** Data dan filter untuk daftar kampanye di beranda. */
export function useCampaignBrowser() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    getCampaigns({ category, search })
      .then(setCampaigns)
      .catch(() => setCampaigns([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  return { categories, campaigns, category, setCategory, search, setSearch, loading };
}
