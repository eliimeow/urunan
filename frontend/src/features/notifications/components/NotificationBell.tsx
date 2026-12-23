import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { EmptyNote } from "@/components/common/EmptyNote";
import { ListSkeleton } from "@/components/common/skeletons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useLoad } from "@/hooks/useLoad";
import { cn } from "@/lib/utils";
import { getNotifications } from "../api";
import { refreshUnread, resetUnread, useUnread } from "../unread";
import { MarkAllReadButton } from "./MarkAllReadButton";
import { NotificationRow } from "./NotificationRow";

const POLL_MS = 30_000;
/** Sisanya di dashboard. */
const LATEST = 5;

const getLatest = () => getNotifications(1).then((page) => page.items.slice(0, LATEST));

/** Lonceng di navbar dengan jumlah yang belum dibaca. Hanya dipasang selama pengguna masuk. */
export function NotificationBell() {
  const { count, rings } = useUnread();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Tab yang tidak dilihat tidak perlu bertanya terus; angkanya diperbarui saat tabnya dibuka lagi
    const check = () => {
      if (document.visibilityState === "visible") refreshUnread();
    };
    check();
    const timer = setInterval(check, POLL_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      resetUnread();
    };
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            size="icon-sm"
            aria-label={count > 0 ? `Notifikasi, ${count} belum dibaca` : "Notifikasi"}
            className="relative shrink-0 bg-highlight"
          />
        }
      >
        {/* key: ayunannya diulang setiap ada yang baru */}
        <Bell key={rings} aria-hidden="true" className={cn(rings > 0 && "bell-ring")} />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-2.5 -right-2.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-border bg-danger px-1 text-xs leading-none font-heading"
          >
            {count > 9 ? "9+" : count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={12} className="w-96 max-w-[calc(100vw-1.5rem)] gap-0 p-0 shadow-shadow">
        <Latest onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function Latest({ onClose }: { onClose: () => void }) {
  const { data, loading, error, reload } = useLoad(getLatest);

  return (
    <>
      <div className="flex min-h-13 items-center justify-between gap-3 border-b-2 border-border px-4 py-2">
        <PopoverTitle className="text-lg">Notifikasi</PopoverTitle>
        <MarkAllReadButton onMarked={reload} />
      </div>
      <div className="max-h-[min(26rem,60svh)] space-y-3 overflow-y-auto p-3">
        {error && (
          <Alert tone="error" className="mt-0">
            {error}
            <Button variant="neutral" size="xs" onClick={reload} className="mt-2">
              Coba lagi
            </Button>
          </Alert>
        )}
        {!data && loading && <ListSkeleton rows={3} />}
        {data?.length === 0 && <EmptyNote>Belum ada notifikasi.</EmptyNote>}
        {data?.map((notification) => (
          <NotificationRow key={notification.id} notification={notification} onOpen={onClose} />
        ))}
      </div>
      <div className="border-t-2 border-border p-3">
        <Link
          href="/dashboard?tab=notifications"
          onClick={onClose}
          className={cn(buttonVariants({ variant: "neutral", size: "sm" }), "w-full")}
        >
          Lihat Semua
        </Link>
      </div>
    </>
  );
}
