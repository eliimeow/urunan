import Link from "next/link";
import { useState } from "react";
import { PagedList } from "@/components/common/PagedList";
import { PanelCard } from "@/components/common/PanelCard";
import { columnFrom } from "@/components/common/Reveal";
import { ThankYouCardSkeleton } from "@/components/common/skeletons";
import { usePagedList } from "@/hooks/usePagedList";
import { myThankYouCards } from "../api";
import { ThankYouCardDialog } from "./ThankYouCardDialog";
import { ThankYouCardRow } from "./ThankYouCardRow";
import { ThankYouCardView } from "./ThankYouCardView";

// Mengikuti lebar panel, bukan layar, karena sidebar bisa dibuka-tutup
const GRID_CLASS = "grid gap-4 @min-[30rem]:grid-cols-2 @min-[30rem]:gap-6 @min-[52rem]:grid-cols-3";

/** Semua kartu apresiasi pengguna, satu untuk setiap donasi yang berhasil. */
export function ThankYouCardCollection() {
  const list = usePagedList(myThankYouCards);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);

  return (
    <PanelCard title="Koleksi Thank You Card" className="mt-6">
      <div className="@container">
        <PagedList
          list={list}
          className={GRID_CLASS}
          itemFrom={columnFrom}
          itemClassName="mx-auto w-full min-w-0 @min-[30rem]:max-w-90"
          skeleton={
            <div className={GRID_CLASS}>
              {Array.from({ length: 3 }, (_, i) => (
                <ThankYouCardSkeleton key={i} className="aspect-auto h-24 @min-[30rem]:aspect-[360/590] @min-[30rem]:h-auto" />
              ))}
            </div>
          }
          emptyText={
            <>
              Belum ada kartu. Anda mendapat satu kartu untuk setiap donasi yang berhasil.{" "}
              <Link href="/" className="text-link">
                Jelajahi kampanye
              </Link>
            </>
          }
          renderItem={(card) => (
            <button
              key={card.id}
              type="button"
              aria-haspopup="dialog"
              aria-label={`Buka Thank You Card untuk ${card.campaign.title}`}
              onClick={() => setOpenOrderId(card.order_id)}
              className="block w-full rounded-base duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-safe:transition-[translate,rotate] motion-safe:hover:-translate-y-1.5 motion-safe:hover:-rotate-1"
            >
              <span aria-hidden="true" className="pointer-events-none block @min-[30rem]:hidden">
                <ThankYouCardRow card={card} />
              </span>
              <span aria-hidden="true" className="pointer-events-none hidden @min-[30rem]:block">
                <ThankYouCardView card={card} showName={!card.is_name_hidden} showAmount />
              </span>
            </button>
          )}
        />
      </div>
      {openOrderId && <ThankYouCardDialog orderId={openOrderId} onClose={() => setOpenOrderId(null)} />}
    </PanelCard>
  );
}
