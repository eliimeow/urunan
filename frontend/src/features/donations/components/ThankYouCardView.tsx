import { Heart } from "lucide-react";
import { forwardRef, type ReactNode } from "react";
import { CardArt } from "@/components/common/illustrations";
import { TierBadge } from "@/components/common/TierBadge";
import { formatDate, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ThankYouCard } from "@/types";
import { CARD_HEIGHT, CARD_WIDTH, cardDesign, cardMessage } from "../thank-you-card";

interface ThankYouCardViewProps {
  card: ThankYouCard;
  showName: boolean;
  showAmount: boolean;
}

/**
 * Thank You Card selebar pembungkusnya. Isinya dirancang pada satu ukuran lalu diskalakan, jadi susunannya
 * sama persis di daftar, di dialog, dan di PNG. `ref` menunjuk kartunya tanpa skala, untuk dibuat PNG.
 */
export const ThankYouCardView = forwardRef<HTMLDivElement, ThankYouCardViewProps>(function ThankYouCardView(
  { card, showName, showAmount },
  ref
) {
  const { art, tone, backdrop: Backdrop, ornaments } = cardDesign(card);
  const [{ shape: Left, className: leftTone }, { shape: Right, className: rightTone }] = ornaments;

  return (
    <div className="@container relative w-full" style={{ aspectRatio: `${CARD_WIDTH} / ${CARD_HEIGHT}` }}>
      {/* tan(atan2()) mengubah perbandingan dua panjang menjadi angka untuk scale() */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ transform: `scale(tan(atan2(100cqw, ${CARD_WIDTH}px)))` }}
      >
        <div
          ref={ref}
          style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
          className="theme-light flex flex-col overflow-hidden rounded-base border-4 border-border bg-secondary-background text-left shadow-shadow"
        >
          <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b-4 border-border px-4">
            <span className="flex items-center gap-2 font-heading">
              <span className="flex size-6 items-center justify-center rounded-base border-2 border-border bg-main text-xs">U</span>
              Urunan
            </span>
            <span className="text-[0.625rem]">{card.order_id}</span>
          </div>

          <div className={`relative isolate h-42 shrink-0 border-b-4 border-border ${tone} bg-grid`}>
            {/* Dipotong sendiri, karena segel hati di bawahnya justru harus keluar dari bidang ini */}
            <div className="absolute inset-0 -z-10 overflow-hidden">
              <Backdrop className="mx-auto -mt-4 size-50 text-secondary-background [&_circle]:hidden" />
            </div>
            <CardArt name={art} className="mx-auto mt-2.5 h-36 decor-float" />
            <Left className={cn("absolute top-4 left-4 size-9 decor-twinkle", leftTone)} />
            <Right className={cn("absolute top-5 right-4 size-9 decor-twinkle", rightTone)} />
            <span
              aria-hidden="true"
              className="absolute right-4 -bottom-8 flex size-14 rotate-12 items-center justify-center rounded-full border-4 border-border bg-warning"
            >
              <Heart className="size-6 fill-danger" strokeWidth={2.5} />
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col px-4 pt-4">
            <p lang="en" className="pr-14 text-[1.7rem] leading-[1.05] font-heading tracking-tight">
              Thank You for Your Kindness!
            </p>
            <div className="mt-3">
              <p className="text-xs">Untuk</p>
              <p className="line-clamp-2 text-xl leading-tight font-heading break-words">{showName ? card.donor_name : "Orang Baik"}</p>
              {/* Tier bisa membantu menebak siapa donaturnya, jadi ikut disembunyikan bersama namanya */}
              {showName && card.tier && <TierBadge tier={card.tier} className="mt-1.5" />}
            </div>
            <p className="my-auto py-2 text-[0.8125rem] leading-snug">{cardMessage(card)}</p>
          </div>

          <dl className="grid shrink-0 grid-cols-2 gap-1 border-t-4 border-border bg-border">
            <Detail label="Kampanye yang didukung" className="col-span-2">
              <span className="line-clamp-2">{card.campaign.title}</span>
            </Detail>
            {showAmount && <Detail label="Donasi">{formatRupiah(card.amount)}</Detail>}
            <Detail label="Tanggal" className={showAmount ? undefined : "col-span-2"}>
              {formatDate(card.paid_at)}
            </Detail>
          </dl>
        </div>
      </div>
    </div>
  );
});

function Detail({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0 bg-background px-4 py-1.5", className)}>
      <dt className="text-[0.6875rem]">{label}</dt>
      <dd className="text-sm leading-tight font-heading break-words">{children}</dd>
    </div>
  );
}
