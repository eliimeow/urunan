import { Quote } from "lucide-react";
import Link from "next/link";
import { BubbleTail, Underlined } from "@/components/common/Decor";
import { Reveal } from "@/components/common/Reveal";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RANK_COLORS } from "@/features/donations/rank-colors";
import { formatRupiah, formatTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry, RecentDonation } from "@/types";

const MAX_MESSAGES = 4;
const MAX_DONORS = 5;
const BUBBLE_COLORS = ["text-highlight", "text-warning", "text-info", "text-accent"];

interface CommunitySectionProps {
  donations: RecentDonation[];
  topDonors: LeaderboardEntry[];
}

/** Pesan dari donatur terbaru dan donatur teratas. */
export function CommunitySection({ donations, topDonors }: CommunitySectionProps) {
  const messages = donations.filter((donation) => donation.message).slice(0, MAX_MESSAGES);
  if (messages.length === 0 && topDonors.length === 0) return null;

  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-[1.6fr_1fr]">
      {messages.length > 0 && (
        <div className="min-w-0">
          <Reveal as="h2" from="left" className="text-3xl">
            Pesan dari <Underlined className="text-highlight">donatur</Underlined>
          </Reveal>
          <ul className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2">
            {messages.map((donation, i) => (
              <Reveal as="li" key={donation.id} from={i % 2 === 0 ? "left" : "below"} className="flex min-w-0 flex-col">
                {/* bg-current: warna balon dan ekornya cukup diatur satu kelas */}
                <div
                  className={cn(
                    "relative flex-1 rounded-base border-2 border-border bg-current p-5 shadow-shadow transition-[rotate] duration-300 hover:rotate-0 motion-reduce:transition-none",
                    i % 2 === 0 ? "-rotate-1" : "rotate-1",
                    BUBBLE_COLORS[i % BUBBLE_COLORS.length]
                  )}
                >
                  <div className="flex gap-3 text-main-foreground">
                    <Quote className="size-7 shrink-0 fill-secondary-background" aria-hidden="true" />
                    <p className="line-clamp-4 min-w-0 text-xl leading-snug font-heading break-words">{donation.message}</p>
                  </div>
                  <BubbleTail className="left-6" />
                </div>
                <div className="mt-8 flex items-center gap-3">
                  <UserAvatar name={donation.donor_name} src={donation.avatar} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="max-w-full truncate font-heading">{donation.donor_name}</p>
                      <Badge className="bg-main font-heading">{formatRupiah(donation.amount)}</Badge>
                      <p className="text-xs">{formatTimeAgo(donation.paid_at)}</p>
                    </div>
                    <Link
                      href={`/campaigns/${donation.campaign.slug}`}
                      className="mt-1 block truncate py-0.5 text-sm underline underline-offset-4 hover:bg-main"
                    >
                      {donation.campaign.title}
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      )}

      {topDonors.length > 0 && (
        <div className="min-w-0">
          <Reveal as="h2" from="above" className="text-3xl">
            Donatur teratas
          </Reveal>
          <Reveal from="right" className="mt-6">
            <Card className="gap-0 overflow-hidden py-0">
              <ol className="row-hover divide-y-2 divide-border">
                {topDonors.slice(0, MAX_DONORS).map((donor) => (
                  <li key={donor.rank_no} className="flex items-center gap-3 px-4 py-3">
                    <Badge variant="neutral" className={cn("font-heading", RANK_COLORS[donor.rank_no])}>
                      #{donor.rank_no}
                    </Badge>
                    <span className="min-w-0 flex-1 truncate">{donor.donor_name}</span>
                    <span className="font-heading whitespace-nowrap">
                      {formatRupiah(donor.total_donated)}
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          </Reveal>
          <Reveal from="below" className="mt-5">
            <Link href="/leaderboard" className={cn(buttonVariants({ variant: "neutral" }), "h-11 w-full")}>
              Lihat Leaderboard
            </Link>
          </Reveal>
        </div>
      )}
    </section>
  );
}
