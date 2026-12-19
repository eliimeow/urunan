import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RANK_COLORS } from "@/features/donations/rank-colors";
import { formatRupiah, formatTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry, RecentDonation } from "@/types";

const MAX_MESSAGES = 4;
const MAX_DONORS = 5;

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
            Pesan dari donatur
          </Reveal>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {messages.map((donation, i) => (
              <Reveal as="li" key={donation.id} from={i % 2 === 0 ? "left" : "below"}>
                <Card size="sm" className="h-full gap-3 px-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={donation.donor_name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-heading">{donation.donor_name}</p>
                      <p className="text-xs">
                        {formatRupiah(donation.amount)}, {formatTimeAgo(donation.paid_at)}
                      </p>
                    </div>
                  </div>
                  <p className="line-clamp-3 break-words">&ldquo;{donation.message}&rdquo;</p>
                  <Link
                    href={`/campaigns/${donation.campaign.slug}`}
                    className="mt-auto line-clamp-1 text-sm underline underline-offset-4 hover:bg-main"
                  >
                    {donation.campaign.title}
                  </Link>
                </Card>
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
            <Card className="gap-0 py-0">
              <ol className="divide-y-2 divide-border">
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
            <Link href="/leaderboard" className="inline-block text-sm text-link">
              Lihat leaderboard lengkap
            </Link>
          </Reveal>
        </div>
      )}
    </section>
  );
}
