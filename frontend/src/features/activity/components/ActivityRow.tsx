import { HandHeart, Megaphone, Newspaper, ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Activity, ActivityType } from "@/types";

/** Warna suka dan tidak suka sama dengan tombolnya di halaman kampanye. */
const TYPES: Record<ActivityType, { icon: LucideIcon; tone: string; label: string }> = {
  donation: { icon: HandHeart, tone: "bg-warning", label: "Berdonasi" },
  like: { icon: ThumbsUp, tone: "bg-main", label: "Menyukai kampanye" },
  dislike: { icon: ThumbsDown, tone: "bg-danger", label: "Tidak menyukai kampanye" },
  campaign: { icon: Megaphone, tone: "bg-accent", label: "Membuat kampanye" },
  update: { icon: Newspaper, tone: "bg-info", label: "Menulis kabar" },
};

export function ActivityRow({ activity }: { activity: Activity }) {
  const { campaign, donation } = activity;
  const { icon: Icon, tone, label } = TYPES[activity.type];

  return (
    <div className="flex flex-col gap-3 rounded-base border-2 border-border bg-background p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-base border-2 border-border", tone)}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span>
              {label}
              {donation && <strong> {formatRupiah(donation.amount)}</strong>}
              {activity.update_title && <strong className="break-words"> {activity.update_title}</strong>}
            </span>
            {donation && <StatusBadge status={donation.status} />}
          </div>
          {campaign.slug ? (
            <Link
              href={`/campaigns/${campaign.slug}`}
              className="mt-1 inline-block max-w-full font-heading break-words underline underline-offset-4 hover:bg-main"
            >
              {campaign.title}
            </Link>
          ) : (
            <p className="mt-1 font-heading break-words">{campaign.title} (tidak tersedia)</p>
          )}
          <p className="mt-1 text-xs">
            {campaign.category && `${campaign.category} • `}Kampanye #{campaign.id} • {formatDateTime(activity.occurred_at)}
          </p>
        </div>
      </div>
      {donation && (
        <Link href={`/donations/${donation.order_id}`} className={cn(buttonVariants({ variant: "neutral", size: "xs" }), "self-start sm:self-center")}>
          Lihat Transaksi
        </Link>
      )}
    </div>
  );
}
