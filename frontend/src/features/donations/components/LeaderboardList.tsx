import { ProgressBar } from "@/components/common/ProgressBar";
import { Reveal } from "@/components/common/Reveal";
import { TierBadge } from "@/components/common/TierBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { formatDate, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/types";
import { RANK_CARD_COLORS, RANK_COLORS } from "../rank-colors";

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  /** Total donasi peringkat 1, pembanding untuk bar setiap donatur. */
  topTotal: number;
}

export function LeaderboardList({ entries, topTotal }: LeaderboardListProps) {
  return (
    <ol aria-label="Peringkat donatur" className="space-y-4">
      {entries.map((row) => {
        const percent = Math.round((row.total_donated / topTotal) * 100);

        return (
          <Reveal as="li" key={row.rank_no} from="left">
            <div className="group flex overflow-hidden rounded-base border-2 border-border bg-secondary-background shadow-shadow transition-all hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none motion-reduce:transition-none">
              <div
                className={cn(
                  "flex w-14 shrink-0 items-center justify-center border-r-2 border-border text-2xl font-heading sm:w-20 sm:text-4xl",
                  RANK_COLORS[row.rank_no] ?? "bg-main"
                )}
              >
                <span className="transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
                  <span className="sr-only">Peringkat </span>
                  {row.rank_no}
                </span>
              </div>
              <div className={cn("min-w-0 flex-1 p-3 sm:px-5 sm:py-4", RANK_CARD_COLORS[row.rank_no])}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                  <UserAvatar name={row.donor_name} src={row.avatar} size="lg" className="max-sm:hidden" />
                  <div className="min-w-0 flex-1">
                    <p className="text-lg leading-tight font-heading break-words sm:text-xl">{row.donor_name}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      {row.tier && <TierBadge tier={row.tier} size="sm" />}
                      <span>
                        {row.donations_count}x donasi, terakhir {formatDate(row.last_donated_at)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xl font-heading whitespace-nowrap sm:text-2xl">{formatRupiah(row.total_donated)}</p>
                </div>
                <ProgressBar
                  percent={percent}
                  label="Total donasi dibanding peringkat 1"
                  hint={`${percent}% dari total peringkat 1`}
                  className="mt-3"
                />
              </div>
            </div>
          </Reveal>
        );
      })}
    </ol>
  );
}
