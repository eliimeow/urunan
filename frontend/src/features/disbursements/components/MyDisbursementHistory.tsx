import { ListTabs } from "@/components/common/ListTabs";
import { PagedList } from "@/components/common/PagedList";
import { PanelCard } from "@/components/common/PanelCard";
import { useFilteredList } from "@/hooks/useFilteredList";
import { useLoad } from "@/hooks/useLoad";
import type { ListFilters } from "@/lib/filtered-list";
import { getMyDisbursementSummary, myDisbursements } from "../api";
import { disbursementTabs } from "../utils";
import { DisbursementRow } from "./DisbursementRow";
import { DisbursementSummaryCards } from "./DisbursementSummaryCards";

/** Riwayat penarikan dari seluruh kampanye milik pengguna. */
export function MyDisbursementHistory() {
  const { data: summary } = useLoad(getMyDisbursementSummary);

  return (
    <div className="mt-6 space-y-6">
      <DisbursementSummaryCards summary={summary} />
      <PanelCard title="Riwayat Penarikan Semua Kampanye">
        <ListTabs
          tabs={disbursementTabs(summary, "Belum ada penarikan. Ajukan dari tab Pencairan di halaman kelola kampanye Anda.")}
          searchable="kampanye, bank, atas nama"
          exportCsv={myDisbursements.exportCsv}
        >
          {(view) => <DisbursementRows {...view} />}
        </ListTabs>
      </PanelCard>
    </div>
  );
}

function DisbursementRows({ filters, empty }: { filters: ListFilters; empty: string }) {
  const list = useFilteredList(myDisbursements, filters);

  return (
    <PagedList
      list={list}
      emptyText={empty}
      renderItem={(item) => <DisbursementRow key={item.id} disbursement={item} showCampaign />}
    />
  );
}
