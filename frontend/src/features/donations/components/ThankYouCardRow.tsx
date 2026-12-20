import { ChevronRight } from "lucide-react";
import { CardArt } from "@/components/common/illustrations";
import { formatDate, formatRupiah } from "@/lib/format";
import type { ThankYouCard } from "@/types";
import { cardDesign } from "../thank-you-card";

/** Versi ringkas Thank You Card untuk panel sempit, supaya koleksinya tidak perlu digulir jauh. */
export function ThankYouCardRow({ card }: { card: ThankYouCard }) {
  const { art, tone } = cardDesign(card);

  return (
    <span className="flex items-stretch overflow-clip rounded-base border-2 border-border bg-secondary-background text-left shadow-shadow">
      {/* String biasa: `cn()` membuang `bg-grid` bila digabung dengan warna latar */}
      <span className={`flex w-12 shrink-0 items-center justify-center border-r-2 border-border p-1 @min-[20rem]:w-20 ${tone} bg-grid`}>
        <CardArt name={art} className="h-14 w-full" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center py-2.5 pl-2.5">
        <span className="line-clamp-2 text-sm leading-tight font-heading break-words">{card.campaign.title}</span>
        <span className="mt-1 text-base leading-tight font-heading wrap-anywhere tabular-nums @min-[20rem]:text-lg">{formatRupiah(card.amount)}</span>
        <span className="mt-0.5 text-xs">{formatDate(card.paid_at)}</span>
      </span>
      <ChevronRight className="mr-2 size-4 shrink-0 self-center" />
    </span>
  );
}
