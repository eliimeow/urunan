import { History } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { Campaign } from "@/types";
import { historyStatus, type HistoryStatus } from "../utils";
import { CampaignCard } from "./CampaignCard";

type Filter = HistoryStatus | "all";

const FILTERS: TabItem<Filter>[] = [
  { value: "all", label: "Semua" },
  { value: "suspended", label: "Disuspend" },
  { value: "permanent", label: "Suspend Permanen" },
  { value: "completed", label: "Selesai" },
  { value: "closed", label: "Ditutup" },
];

/** Kampanye yang sudah tidak berjalan; detail dan bandingnya ada di halaman kelola. */
export function CampaignHistory({ campaigns }: { campaigns: Campaign[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const history = campaigns.flatMap((campaign) => {
    const status = historyStatus(campaign);
    return status ? [{ campaign, status }] : [];
  });
  const shown = history.filter((item) => filter === "all" || item.status === filter);
  const count = (value: Filter) => history.filter((item) => value === "all" || item.status === value).length;

  // "Ditutup" hanya ada pada data lama; sekarang admin menandai kampanye sebagai selesai
  const filters = FILTERS.filter((item) => item.value !== "closed" || count("closed") > 0);

  return (
    <div className="mt-6 space-y-6">
      <h2 className="text-xl">Riwayat Kampanye</h2>
      <Tabs items={filters.map((item) => ({ ...item, label: `${item.label} (${count(item.value)})` }))} value={filter} onChange={setFilter} />

      {shown.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <History />
            </EmptyMedia>
            <EmptyTitle>Tidak ada riwayat</EmptyTitle>
            <EmptyDescription>Kampanye yang disuspend atau selesai akan tampil di sini.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(({ campaign, status }) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              manageHref={`/dashboard/campaigns/${campaign.id}`}
              badge={<StatusBadge status={status} />}
            />
          ))}
        </div>
      )}
    </div>
  );
}
