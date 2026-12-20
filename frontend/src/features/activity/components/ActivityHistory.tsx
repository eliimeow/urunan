import Link from "next/link";
import { useCallback } from "react";
import { ListTabs, type ListTab } from "@/components/common/ListTabs";
import { PagedList } from "@/components/common/PagedList";
import { PanelCard } from "@/components/common/PanelCard";
import { usePagedList } from "@/hooks/usePagedList";
import type { ListFilters } from "@/lib/filtered-list";
import type { Category } from "@/types";
import { getMyActivities } from "../api";
import { ActivityRow } from "./ActivityRow";

const TABS: ListTab[] = [
  { value: "all", label: "Semua", statuses: "", empty: "Anda belum memiliki aktivitas." },
  { value: "donation", label: "Donasi", statuses: "donation", empty: "Anda belum pernah berdonasi." },
  { value: "like", label: "Suka", statuses: "like", empty: "Belum ada kampanye yang Anda sukai." },
  { value: "dislike", label: "Tidak Suka", statuses: "dislike", empty: "Tidak ada kampanye yang tidak Anda sukai." },
];

const CAMPAIGNER_TABS: ListTab[] = [
  { value: "campaign", label: "Kampanye Dibuat", statuses: "campaign", empty: "Anda belum membuat kampanye." },
  { value: "update", label: "Kabar", statuses: "update", empty: "Anda belum menulis kabar terbaru." },
];

interface ActivityHistoryProps {
  categories: Category[];
  isCampaigner: boolean;
}

/** Semua aktivitas pengguna; tabnya per jenis aktivitas, dan kategorinya milik kampanye. */
export function ActivityHistory({ categories, isCampaigner }: ActivityHistoryProps) {
  return (
    <PanelCard title="Aktivitas Saya" className="mt-6">
      <ListTabs
        tabs={isCampaigner ? [...TABS, ...CAMPAIGNER_TABS] : TABS}
        searchable="judul, kategori"
        filters={[
          {
            param: "category",
            label: "Filter kategori kampanye",
            allLabel: "Semua kategori",
            options: categories.map(({ id, name }) => ({ value: String(id), label: name })),
          },
        ]}
      >
        {(view) => <ActivityRows {...view} />}
      </ListTabs>
    </PanelCard>
  );
}

function ActivityRows({ filters, empty }: { filters: ListFilters; empty: string }) {
  const fetchPage = useCallback((page: number) => getMyActivities(filters, page), [filters]);
  const list = usePagedList(fetchPage);

  return (
    <PagedList
      list={list}
      emptyText={
        <>
          {empty}{" "}
          <Link href="/" className="text-link">
            Jelajahi kampanye
          </Link>
        </>
      }
      renderItem={(activity) => <ActivityRow key={`${activity.type}-${activity.id}`} activity={activity} />}
    />
  );
}
