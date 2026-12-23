import { PagedList } from "@/components/common/PagedList";
import { PanelCard } from "@/components/common/PanelCard";
import { usePagedList } from "@/hooks/usePagedList";
import { getNotifications } from "../api";
import { MarkAllReadButton } from "./MarkAllReadButton";
import { NotificationRow } from "./NotificationRow";

/** Semua notifikasi pengguna, di dashboard. */
export function NotificationList() {
  const list = usePagedList(getNotifications);

  return (
    <PanelCard title="Notifikasi" className="mt-6">
      <div className="mb-4 empty:hidden">
        <MarkAllReadButton onMarked={list.reload} />
      </div>
      <PagedList
        list={list}
        emptyText="Belum ada notifikasi. Donasi masuk, keputusan admin, dan kabar kampanye akan muncul di sini."
        renderItem={(notification) => <NotificationRow key={notification.id} notification={notification} />}
      />
    </PanelCard>
  );
}
