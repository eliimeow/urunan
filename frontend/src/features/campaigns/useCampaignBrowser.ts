import { useCallback, useEffect, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePagedList } from "@/hooks/usePagedList";
import type { Category } from "@/types";
import { getCampaigns, getCategories } from "./api";

/** Data dan filter untuk daftar kampanye di beranda. */
export function useCampaignBrowser() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  const query = useDebouncedValue(search.trim());

  const fetchPage = useCallback(
    (page: number) => getCampaigns({ category, search: query, page }),
    [category, query]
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

  function resetFilters() {
    setCategory("");
    changeSearch("");
  }

  return {
    categories,
    category,
    setCategory: changeCategory,
    search,
    setSearch: changeSearch,
    resetFilters,
    list,
  };
}
