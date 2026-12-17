import { useCallback, useEffect, useState } from "react";
import { usePagedList } from "@/hooks/usePagedList";
import type { Category } from "@/types";
import { getCampaigns, getCategories } from "./api";

/** Data dan filter untuk daftar kampanye di beranda. */
export function useCampaignBrowser() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  const fetchPage = useCallback(
    (page: number) => getCampaigns({ category, search, page }),
    [category, search]
  );
  const list = usePagedList(fetchPage);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  // Hasil filter baru selalu dimulai dari halaman pertama
  function changeCategory(slug: string) {
    setCategory(slug);
    list.setPage(1);
  }

  function changeSearch(text: string) {
    setSearch(text);
    list.setPage(1);
  }

  return {
    categories,
    category,
    setCategory: changeCategory,
    search,
    setSearch: changeSearch,
    list,
  };
}
