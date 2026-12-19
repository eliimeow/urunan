import { api } from "@/lib/api-client";
import { filteredList } from "@/lib/filtered-list";
import { fromPaginator } from "@/lib/pagination";
import type { DisbursementSummary, MyDisbursement, PageMeta } from "@/types";

/** Penarikan dari semua kampanye milik sendiri. */
export const myDisbursements = filteredList<MyDisbursement, { data: MyDisbursement[] } & PageMeta>(
  "/api/my/disbursements",
  "riwayat-penarikan",
  fromPaginator
);

export const getMyDisbursementSummary = () =>
  api.get<{ summary: DisbursementSummary }>("/api/my/disbursements/summary").then((res) => res.summary);
