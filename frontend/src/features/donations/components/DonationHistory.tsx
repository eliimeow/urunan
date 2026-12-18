import Link from "next/link";
import { PagedList } from "@/components/common/PagedList";
import { Reveal } from "@/components/common/Reveal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { usePagedList } from "@/hooks/usePagedList";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Donation } from "@/types";
import { getMyDonations } from "../api";

export function DonationHistory() {
  const list = usePagedList(getMyDonations);

  return (
    <Reveal className="mt-6">
      <Card>
        <CardHeader>
          <h2 className="text-xl">Riwayat Donasi Saya</h2>
        </CardHeader>
        <CardContent>
          <PagedList
            list={list}
            emptyText={
              <>
                Anda belum memiliki riwayat donasi.{" "}
                <Link href="/" className="text-link">
                  Jelajahi kampanye
                </Link>
              </>
            }
            renderItem={(donation) => <DonationRow key={donation.id} donation={donation} />}
          />
        </CardContent>
      </Card>
    </Reveal>
  );
}

function DonationRow({ donation }: { donation: Donation }) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-base border-2 border-border bg-background p-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <Link href={`/campaigns/${donation.campaign?.slug}`} className="font-heading hover:underline">
          {donation.campaign?.title}
        </Link>
        <p className="mt-1 text-xs break-words">
          Order: {donation.order_id} &bull; {formatDate(donation.created_at)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-heading">{formatRupiah(donation.amount)}</span>
        <StatusBadge status={donation.status} />
        <Link
          href={`/donations/${donation.order_id}`}
          className={buttonVariants({ variant: "neutral", size: "xs" })}
        >
          Detail
        </Link>
      </div>
    </div>
  );
}
