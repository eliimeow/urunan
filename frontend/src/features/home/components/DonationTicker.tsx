import { Heart } from "lucide-react";
import { Reveal } from "@/components/common/Reveal";
import { Marquee } from "@/components/ui/marquee";
import { formatRupiah, formatTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HomeData, MarqueeSettings } from "@/types";

const ICON_COLORS = ["bg-highlight", "bg-main", "bg-info", "bg-accent"];

const SECONDS_PER_ITEM: Record<MarqueeSettings["speed"], number> = { slow: 10, normal: 6.5, fast: 3.5 };

/** Pita berjalan berisi kartu donasi; pilihan donasi dan kecepatannya diatur admin di Konfigurasi Web. */
export function DonationTicker({ marquee }: { marquee: HomeData["marquee"] | undefined }) {
  if (!marquee || marquee.donations.length === 0) return null;

  return (
    <Reveal as="section" from="above" step={0} aria-label="Donasi dari para donatur">
      <Marquee
        items={marquee.donations}
        secondsPerItem={SECONDS_PER_ITEM[marquee.speed]}
        className="border-t-0 bg-warning"
        renderItem={(donation, i) => (
          <div
            className="flex items-stretch overflow-hidden rounded-base border-2 border-border bg-secondary-background text-sm whitespace-nowrap shadow-shadow"
          >
            <span
              className={cn(
                "flex items-center border-r-2 border-border px-3",
                ICON_COLORS[i % ICON_COLORS.length]
              )}
            >
              <Heart className="size-5 fill-secondary-background" aria-hidden="true" />
            </span>
            <span className="flex items-center gap-2 px-3 py-2">
              <span className="font-heading">{donation.donor_name}</span>
              berdonasi
              <span className="rounded-base border-2 border-border bg-main px-2 font-heading">
                {formatRupiah(donation.amount)}
              </span>
              <span className="text-xs">{formatTimeAgo(donation.paid_at)}</span>
            </span>
          </div>
        )}
      />
    </Reveal>
  );
}
