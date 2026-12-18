import { PagedList } from "@/components/common/PagedList";
import { Reveal, type RevealFrom } from "@/components/common/Reveal";
import { CampaignGridSkeleton } from "@/components/common/skeletons";
import type { PagedListState } from "@/hooks/usePagedList";
import type { Campaign } from "@/types";
import { CampaignCard } from "./CampaignCard";

/** Kolom kiri masuk dari kiri, tengah dari bawah, kanan dari kanan. */
const COLUMN_FROM: RevealFrom[] = ["left", "below", "right"];

export function CampaignGrid({ list }: { list: PagedListState<Campaign> }) {
  return (
    <PagedList
      list={list}
      emptyText="Belum ada kampanye yang sesuai dengan pencarian Anda."
      skeleton={<CampaignGridSkeleton />}
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      renderItem={(campaign, i) => (
        <Reveal key={campaign.id} from={COLUMN_FROM[i % COLUMN_FROM.length]} className="grid min-w-0">
          <CampaignCard campaign={campaign} />
        </Reveal>
      )}
    />
  );
}
