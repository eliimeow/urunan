import { api } from "@/lib/api-client";
import { fromPaginator } from "@/lib/pagination";
import type { DisbursementSummary, MyDisbursement, Page, PageMeta } from "@/types";
import type { DisbursementFilter } from "./utils";

/** Penarikan dari semua kampanye milik sendiri. */
export function getMyDisbursements(filter: DisbursementFilter, page: number): Promise<Page<MyDisbursement>> {
  const params = new URLSearchParams({ page: String(page) });
  if (filter !== "all") params.set("status", filter);

  return api.get<{ data: MyDisbursement[] } & PageMeta>(`/api/my/disbursements?${params}`).then(fromPaginator);
}

export const getMyDisbursementSummary = () =>
  api.get<{ summary: DisbursementSummary }>("/api/my/disbursements/summary").then((res) => res.summary);
