import { useCallback, useState } from "react";
import { PagedList } from "@/components/common/PagedList";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { TierBadge } from "@/components/common/TierBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { usePagedList } from "@/hooks/usePagedList";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { getCampaignDonations, type DonationSort } from "../api";

const SORTS: TabItem<DonationSort>[] = [
  { value: "latest", label: "Terbaru" },
  { value: "largest", label: "Terbesar" },
];

interface DonorListProps {
  campaign: Campaign;
  emptyText?: string;
}

export function DonorList({ campaign, emptyText = "Jadilah donatur pertama untuk kampanye ini!" }: DonorListProps) {
  const [sort, setSort] = useState<DonationSort>("latest");

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p>
          <span className="text-2xl font-heading">{formatNumber(campaign.donors_count)}</span> donatur
        </p>
        <Tabs items={SORTS} value={sort} onChange={setSort} />
      </div>
      {/* key: ganti urutan selalu mulai lagi dari halaman pertama */}
      <DonationPages key={sort} campaignId={campaign.id} sort={sort} emptyText={emptyText} />
    </div>
  );
}

function DonationPages({ campaignId, sort, emptyText }: { campaignId: number; sort: DonationSort; emptyText: string }) {
  const fetchPage = useCallback(
    (page: number) => getCampaignDonations(campaignId, sort, page),
    [campaignId, sort]
  );
  const list = usePagedList(fetchPage);

  return (
    <PagedList
      list={list}
      emptyText={emptyText}
      renderItem={(donation) => (
        <div
          key={donation.id}
          className="flex flex-wrap items-start gap-3 rounded-base border-2 border-border bg-background p-4"
        >
          <UserAvatar name={donation.donor_name} src={donation.avatar} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="min-w-0 font-heading break-words">{donation.donor_name}</p>
              {donation.tier && <TierBadge tier={donation.tier} size="sm" />}
            </div>
            {donation.message && <p className="mt-1 text-sm">&ldquo;{donation.message}&rdquo;</p>}
            <p className="mt-1 text-xs">{formatDate(donation.paid_at)}</p>
          </div>
          <span className="font-heading whitespace-nowrap">{formatRupiah(donation.amount)}</span>
        </div>
      )}
    />
  );
}
