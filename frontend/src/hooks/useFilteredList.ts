import { useCallback } from "react";
import type { FilteredList, ListFilters } from "@/lib/filtered-list";
import { usePagedList } from "./usePagedList";

/** Memuat daftar sesuai filter dari ListTabs. `source` harus stabil, misalnya dari api.ts. */
export function useFilteredList<T>(source: FilteredList<T>, filters: ListFilters) {
  const fetchPage = useCallback((page: number) => source.list(filters, page), [source, filters]);
  return usePagedList(fetchPage);
}
