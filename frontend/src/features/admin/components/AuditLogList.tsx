import { formatDate } from "@/lib/format";
import { getAuditLogs } from "../api";
import { useAdminList } from "../useAdminList";
import { AdminList } from "./AdminList";

export function AuditLogList() {
  const list = useAdminList(getAuditLogs);

  return (
    <AdminList
      list={list}
      emptyText="Belum ada audit log."
      className="space-y-2 text-xs"
      renderItem={(log) => (
        <div
          key={log.id}
          className="flex justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
        >
          <div>
            <span className="font-bold text-slate-900">{log.action}</span>{" "}
            <span className="text-slate-500">
              oleh {log.user?.name || "System"} ({log.auditable_type.split("\\").pop()} #{log.auditable_id})
            </span>
          </div>
          <span className="text-slate-400">{formatDate(log.created_at)}</span>
        </div>
      )}
    />
  );
}
