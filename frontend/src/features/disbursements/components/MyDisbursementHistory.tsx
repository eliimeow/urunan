import { useCallback, useState } from "react";
import { PagedList } from "@/components/common/PagedList";
import { Reveal } from "@/components/common/Reveal";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { getMyDisbursements, getMyDisbursementSummary } from "../api";
import type { DisbursementFilter } from "../utils";
import { DisbursementRow } from "./DisbursementRow";
import { DisbursementSummaryCards } from "./DisbursementSummaryCards";

/** Riwayat penarikan dari seluruh kampanye milik pengguna. */
export function MyDisbursementHistory() {
  const [filter, setFilter] = useState<DisbursementFilter>("all");
  const { data: summary } = useLoad(getMyDisbursementSummary);

  return (
    <div className="mt-6 space-y-6">
      <DisbursementSummaryCards summary={summary} filter={filter} onFilterChange={setFilter} />
      <Reveal>
        <Card>
          <CardHeader>
            <h2 className="text-xl">Riwayat Penarikan Semua Kampanye</h2>
          </CardHeader>
          <CardContent>
            {/* key: ganti status selalu mulai lagi dari halaman pertama */}
            <DisbursementPages key={filter} filter={filter} />
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}

function DisbursementPages({ filter }: { filter: DisbursementFilter }) {
  const fetchPage = useCallback((page: number) => getMyDisbursements(filter, page), [filter]);
  const list = usePagedList(fetchPage);

  return (
    <PagedList
      list={list}
      emptyText={
        filter === "all"
          ? "Belum ada penarikan. Ajukan dari tab Pencairan di halaman kelola kampanye Anda."
          : "Tidak ada penarikan dengan status ini."
      }
      renderItem={(item) => <DisbursementRow key={item.id} disbursement={item} showCampaign />}
    />
  );
}
