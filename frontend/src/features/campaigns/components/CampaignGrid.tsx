import type { ReactNode } from "react";
import { PagedList } from "@/components/common/PagedList";
import { columnFrom } from "@/components/common/Reveal";
import { CampaignGridSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import type { PagedListState } from "@/hooks/usePagedList";
import type { Campaign } from "@/types";
import { CampaignCard } from "./CampaignCard";

interface CampaignGridProps {
  list: PagedListState<Campaign>;
  /** Diisi saat pencarian atau kategori sedang dipakai, untuk kembali ke semua kampanye. */
  onResetFilters?: () => void;
  /** Keterangan saat daftarnya kosong tanpa filter. */
  emptyText?: ReactNode;
}

export function CampaignGrid({
  list,
  onResetFilters,
  emptyText = "Belum ada kampanye yang sedang berjalan. Silakan kembali lagi nanti.",
}: CampaignGridProps) {
  return (
    <PagedList
      list={list}
      emptyText={
        onResetFilters ? (
          <>
            <p className="text-lg font-heading">Kampanye tidak ditemukan</p>
            <p className="mt-1">Coba kata kunci yang lebih umum atau kategori lain.</p>
            <Button onClick={onResetFilters} className="mt-5 h-11">
              Lihat Semua Kampanye
            </Button>
          </>
        ) : (
          emptyText
        )
      }
      skeleton={<CampaignGridSkeleton />}
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      itemFrom={columnFrom}
      itemClassName="grid min-w-0"
      renderItem={(campaign) => <CampaignCard key={campaign.id} campaign={campaign} />}
    />
  );
}
