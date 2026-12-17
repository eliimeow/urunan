import { PagedList } from "@/components/common/PagedList";
import { usePagedList } from "@/hooks/usePagedList";
import { formatDate } from "@/lib/format";
import { getAuditLogs } from "../api";

export function AuditLogList() {
  const list = usePagedList(getAuditLogs);

  return (
    <PagedList
      list={list}
      emptyText="Belum ada audit log."
      className="space-y-2 text-sm"
      renderItem={(log) => (
        <div
          key={log.id}
          className="flex flex-wrap justify-between gap-x-4 rounded-base border-2 border-border bg-background px-3 py-2"
        >
          <div>
            <span className="font-heading">{log.action}</span>{" "}
            <span>
              oleh {log.user?.name || "System"} ({log.auditable_type.split("\\").pop()} #{log.auditable_id})
            </span>
          </div>
          <span>{formatDate(log.created_at)}</span>
        </div>
      )}
    />
  );
}
