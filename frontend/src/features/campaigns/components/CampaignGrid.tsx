import { PagedList } from "@/components/common/PagedList";
import type { PagedListState } from "@/hooks/usePagedList";
import type { Campaign } from "@/types";
import { CampaignCard } from "./CampaignCard";

export function CampaignGrid({ list }: { list: PagedListState<Campaign> }) {
  return (
    <PagedList
      list={list}
      emptyText="Belum ada kampanye yang sesuai dengan pencarian Anda."
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      renderItem={(campaign) => <CampaignCard key={campaign.id} campaign={campaign} />}
    />
  );
}
