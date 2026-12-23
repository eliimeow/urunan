import { BadgeCheck, BadgeX, Banknote, BanknoteX, HandCoins, Megaphone, MegaphoneOff, Newspaper, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { formatTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { NotificationType, UserNotification } from "@/types";
import { markRead } from "../unread";

const LOOKS: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  donation: { icon: HandCoins, tone: "bg-main" },
  campaign_approved: { icon: Megaphone, tone: "bg-main" },
  campaign_rejected: { icon: MegaphoneOff, tone: "bg-danger" },
  verification_approved: { icon: BadgeCheck, tone: "bg-main" },
  verification_rejected: { icon: BadgeX, tone: "bg-danger" },
  disbursement_processed: { icon: Banknote, tone: "bg-main" },
  disbursement_failed: { icon: BanknoteX, tone: "bg-danger" },
  campaign_update: { icon: Newspaper, tone: "bg-info" },
};

interface NotificationRowProps {
  notification: UserNotification;
  /** Dipanggil saat barisnya ditekan, sebelum halamannya dibuka. */
  onOpen?: () => void;
}

/** Satu notifikasi; menekannya menandai sudah dibaca dan membuka halaman terkait. */
export function NotificationRow({ notification, onOpen }: NotificationRowProps) {
  const { icon: Icon, tone } = LOOKS[notification.type];
  const unread = notification.read_at === null;

  function open() {
    // Gagal menandai tidak perlu menghalangi pengguna membuka halamannya
    if (unread) markRead(notification.id).catch(() => {});
    onOpen?.();
  }

  return (
    <Link
      href={notification.link}
      onClick={open}
      className={cn(
        "flex gap-3 rounded-base border-2 border-border p-3 row-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        unread ? "bg-background" : "bg-secondary-background"
      )}
    >
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-base border-2 border-border", tone)}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm wrap-anywhere", unread && "font-heading")}>{notification.title}</span>
        <span className="mt-0.5 line-clamp-3 text-sm wrap-anywhere">{notification.body}</span>
        <span className="mt-1 block text-xs">{formatTimeAgo(notification.created_at)}</span>
      </span>
      {unread && (
        <span className="mt-1 size-3 shrink-0 rounded-full border-2 border-border bg-danger">
          <span className="sr-only">Belum dibaca</span>
        </span>
      )}
    </Link>
  );
}
