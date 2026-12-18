import { Download, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Combobox } from "@/components/common/Combobox";
import { LoadingButton } from "@/components/common/LoadingButton";
import { PagedList } from "@/components/common/PagedList";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePagedList } from "@/hooks/usePagedList";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { AuditLogFilterOptions } from "@/types";
import { exportAuditLogs, getAuditLogFilters, getAuditLogs, type AuditLogFilters } from "../api";

/** "App\Models\Campaign" menjadi "Campaign". */
const typeLabel = (type: string): string => type.split("\\").pop() ?? type;

export function AuditLogList() {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const [action, setAction] = useState("");
  const [type, setType] = useState("");
  const [userId, setUserId] = useState("");
  const [options, setOptions] = useState<AuditLogFilterOptions>({ actions: [], types: [], users: [] });
  const [exporting, setExporting] = useState(false);
  const filters: AuditLogFilters = { q: query, action, type, user_id: userId };

  useEffect(() => {
    getAuditLogFilters()
      .then(setOptions)
      .catch((err) => toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal memuat pilihan filter.") }));
  }, []);

  async function handleExport() {
    setExporting(true);
    try {
      await exportAuditLogs(filters);
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal mengekspor audit log.") });
    }
    setExporting(false);
  }

  return (
    <div>
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              maxLength={100}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aksi, admin, IP, atau nomor objek (#4)..."
              aria-label="Cari audit log"
              className="pl-9"
            />
          </div>
          <LoadingButton loading={exporting} onClick={handleExport}>
            <Download /> Export CSV
          </LoadingButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Combobox
            label="Filter aksi"
            allLabel="Semua aksi"
            searchPlaceholder="Cari aksi..."
            options={options.actions.map((value) => ({ value, label: value }))}
            value={action}
            onChange={setAction}
          />
          <Combobox
            label="Filter objek"
            allLabel="Semua objek"
            searchPlaceholder="Cari objek..."
            options={options.types.map((value) => ({ value, label: typeLabel(value) }))}
            value={type}
            onChange={setType}
          />
          <Combobox
            label="Filter admin"
            allLabel="Semua admin"
            searchPlaceholder="Cari admin..."
            options={options.users.map((user) => ({ value: String(user.id), label: `${user.name} (${user.email})` }))}
            value={userId}
            onChange={setUserId}
          />
        </div>
      </div>

      {/* Dipasang ulang saat filter berganti, jadi kembali ke halaman 1 */}
      <AuditLogRows key={JSON.stringify(filters)} filters={filters} />
    </div>
  );
}

function AuditLogRows({ filters }: { filters: AuditLogFilters }) {
  const { q, action, type, user_id } = filters;
  const fetchPage = useCallback((page: number) => getAuditLogs({ q, action, type, user_id }, page), [q, action, type, user_id]);
  const list = usePagedList(fetchPage);
  const filtered = Boolean(q || action || type || user_id);

  return (
    <PagedList
      list={list}
      emptyText={filtered ? "Tidak ada audit log yang cocok." : "Belum ada audit log."}
      className="space-y-2 text-sm"
      renderItem={(log) => (
        <div
          key={log.id}
          className="flex flex-wrap justify-between gap-x-4 rounded-base border-2 border-border bg-background px-3 py-2"
        >
          <div>
            <span className="font-heading">{log.action}</span>{" "}
            <span>
              oleh {log.user?.name || "System"} ({typeLabel(log.auditable_type)} #{log.auditable_id})
            </span>
          </div>
          <time dateTime={log.created_at}>{formatDateTime(log.created_at, true)}</time>
        </div>
      )}
    />
  );
}
