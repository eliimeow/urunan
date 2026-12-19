import { ListTabs, type ListTab } from "@/components/common/ListTabs";
import { PagedList } from "@/components/common/PagedList";
import { PanelCard } from "@/components/common/PanelCard";
import { useFilteredList } from "@/hooks/useFilteredList";
import type { ListFilters } from "@/lib/filtered-list";
import type { Campaign } from "@/types";
import { myCampaignHistory } from "../api";
import { historyStatus, type HistoryStatus } from "../utils";
import { CampaignHistoryRow } from "./CampaignHistoryRow";

const STATUS_TABS: { status: HistoryStatus; label: string }[] = [
  { status: "suspended", label: "Disuspend" },
  { status: "permanent", label: "Suspend Permanen" },
  { status: "completed", label: "Selesai" },
  { status: "closed", label: "Ditutup" },
];

/** Tab per status dengan jumlahnya; `campaigns` null selama belum dimuat. */
function historyTabs(campaigns: Campaign[] | null): ListTab[] {
  const statuses = campaigns?.map(historyStatus).filter((status) => status !== null);
  const count = (status: HistoryStatus) => statuses?.filter((item) => item === status).length;
  const label = (text: string, total: number | undefined) => (total === undefined ? text : `${text} (${total})`);

  return [
    {
      value: "all",
      label: label("Semua", statuses?.length),
      statuses: "",
      empty: "Kampanye yang disuspend atau selesai akan tampil di sini.",
    },
    // "Ditutup" hanya ada pada data lama; sekarang admin menandai kampanye sebagai selesai
    ...STATUS_TABS.filter(({ status }) => status !== "closed" || count("closed")).map((tab) => ({
      value: tab.status,
      label: label(tab.label, count(tab.status)),
      statuses: tab.status,
      empty: "Tidak ada kampanye dengan status ini.",
    })),
  ];
}

/** Kampanye yang sudah tidak berjalan. `campaigns` hanya untuk jumlah di tab; daftarnya dimuat sendiri. */
export function CampaignHistory({ campaigns }: { campaigns: Campaign[] | null }) {
  return (
    <PanelCard title="Riwayat Kampanye" className="mt-6">
      <ListTabs tabs={historyTabs(campaigns)} searchable="judul, kategori" exportCsv={myCampaignHistory.exportCsv}>
        {(view) => <CampaignHistoryRows {...view} />}
      </ListTabs>
    </PanelCard>
  );
}

function CampaignHistoryRows({ filters, empty }: { filters: ListFilters; empty: string }) {
  const list = useFilteredList(myCampaignHistory, filters);

  return (
    <PagedList list={list} emptyText={empty} renderItem={(campaign) => <CampaignHistoryRow key={campaign.id} campaign={campaign} />} />
  );
}
