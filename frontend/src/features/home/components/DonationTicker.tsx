import { Heart } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { formatRupiah, formatTimeAgo } from "@/lib/format";
import type { RecentDonation } from "@/types";

const MIN_ITEMS = 8;

/** Pita berjalan berisi donasi terbaru; berhenti saat disorot atau difokus. */
export function DonationTicker({ donations }: { donations: RecentDonation[] }) {
  if (donations.length === 0) return null;

  // Ulangi daftar pendek agar satu putaran tetap memenuhi layar lebar
  const repeat = Math.ceil(MIN_ITEMS / donations.length);
  const track = Array.from({ length: repeat * 2 }, () => donations).flat();

  return (
    <Reveal
      as="section"
      from="above"
      step={0}
      aria-label="Donasi terbaru"
      className="overflow-hidden border-b-4 border-border bg-foreground py-3 text-sm text-secondary-background motion-reduce:overflow-x-auto"
    >
      <ul className="flex w-max animate-marquee hover:[animation-play-state:paused] has-focus-visible:[animation-play-state:paused] motion-reduce:animate-none">
        {track.map((donation, i) => {
          const isCopy = i >= donations.length;
          return (
            <li key={i} aria-hidden={isCopy} className={isCopy ? "motion-reduce:hidden" : undefined}>
              <Link
                href={`/campaigns/${donation.campaign.slug}`}
                tabIndex={isCopy ? -1 : undefined}
                className="flex items-center gap-2 px-5 whitespace-nowrap hover:underline focus-visible:underline focus-visible:outline-none"
              >
                <Heart className="size-4 fill-danger text-danger" aria-hidden="true" />
                <span className="font-heading">{donation.donor_name}</span>
                berdonasi
                <span className="font-heading text-main">{formatRupiah(donation.amount)}</span>
                <span className="opacity-70">{formatTimeAgo(donation.paid_at)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Reveal>
  );
}
