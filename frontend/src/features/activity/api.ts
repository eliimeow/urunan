import { api } from "@/lib/api-client";
import { toParams, type ListFilters } from "@/lib/filtered-list";
import { fromPaginator } from "@/lib/pagination";
import type { Activity, PageMeta } from "@/types";

export const getMyActivities = (filters: ListFilters, page: number) =>
  api
    .get<{ data: Activity[] } & PageMeta>(`/api/my/activities?${toParams({ ...filters, page: String(page) })}`)
    .then(fromPaginator);
