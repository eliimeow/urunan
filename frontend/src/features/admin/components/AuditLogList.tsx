import { ArrowRightLeft, ScrollText, UserRound } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Combobox } from "@/components/common/Combobox";
import { PagedList } from "@/components/common/PagedList";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePagedList } from "@/hooks/usePagedList";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AuditLogFilterOptions, AuditLogItem } from "@/types";
import { exportAuditLogs, getAuditLogFilters, getAuditLogs, type AuditLogFilters } from "../api";
import { ClickableRow, RowTitle } from "@/components/common/DataRow";
import { DetailDialog, Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { ExportButton } from "@/components/common/ExportButton";
import { SearchInput } from "@/components/common/SearchInput";

/** "App\Models\Campaign" menjadi "Campaign". */
const typeLabel = (type: string): string => type.split("\\").pop() ?? type;

export function AuditLogList() {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const [action, setAction] = useState("");
  const [type, setType] = useState("");
  const [userId, setUserId] = useState("");
  const [options, setOptions] = useState<AuditLogFilterOptions>({ actions: [], types: [], users: [] });
  const filters: AuditLogFilters = { q: query, action, type, user_id: userId };

  useEffect(() => {
    getAuditLogFilters()
      .then(setOptions)
      .catch((err) => toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal memuat pilihan filter.") }));
  }, []);

  return (
    <div>
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput
            label="Cari audit log"
            placeholder="Cari aksi, admin, IP, atau nomor objek (#4)..."
            value={search}
            onChange={setSearch}
          />
          <ExportButton onExport={() => exportAuditLogs(filters)} />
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
  const [detail, setDetail] = useState<AuditLogItem | null>(null);
  const filtered = Boolean(q || action || type || user_id);

  return (
    <>
      <PagedList
        list={list}
        emptyText={filtered ? "Tidak ada audit log yang cocok." : "Belum ada audit log."}
        className="space-y-2 text-sm"
        renderItem={(log) => (
          <ClickableRow key={log.id} className="flex-wrap gap-x-4 px-3 py-2">
            <div>
              <RowTitle onOpen={() => setDetail(log)}>{log.action}</RowTitle>{" "}
              <span>
                oleh {log.user?.name || "System"} ({typeLabel(log.auditable_type)} #{log.auditable_id})
              </span>
            </div>
            <time dateTime={log.created_at}>{formatDateTime(log.created_at, true)}</time>
          </ClickableRow>
        )}
      />

      {detail && (
        <DetailDialog
          title={detail.action}
          description={`Detail audit log #${detail.id}`}
          icon={ScrollText}
          tone="bg-accent"
          onClose={() => setDetail(null)}
        >
          <Section title="Perubahan data" icon={ArrowRightLeft}>
            <AuditChanges log={detail} />
          </Section>
          <Section title="Pelaku & waktu" icon={UserRound} tone="bg-warning">
            <InfoGrid>
              <Info label="Admin">{detail.user?.name ?? "System"}</Info>
              <Info label="Email">{detail.user?.email ?? "-"}</Info>
              <Info label="Objek">
                {typeLabel(detail.auditable_type)} #{detail.auditable_id}
              </Info>
              <Info label="Waktu">{formatDateTime(detail.created_at, true)}</Info>
              <Info label="Alamat IP" wide>
                {detail.ip_address ?? "-"}
              </Info>
              <Info label="Perangkat" wide>
                {detail.user_agent ?? "-"}
              </Info>
            </InfoGrid>
          </Section>
        </DetailDialog>
      )}
    </>
  );
}

const VALUE_BOX = "inline-block rounded-base border-2 border-border px-2 py-0.5 font-heading break-words";

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "-";
  return typeof value === "string" ? value : JSON.stringify(value);
};

/** Nilai lama dan baru per kolom; yang berubah diberi warna merah dan hijau. */
function AuditChanges({ log }: { log: AuditLogItem }) {
  const fields = Array.from(new Set([...Object.keys(log.old_values ?? {}), ...Object.keys(log.new_values ?? {})]));
  if (fields.length === 0) return <TextBlock>Tidak ada perubahan data yang dicatat.</TextBlock>;

  return (
    <Table className="border-0">
      <TableHeader>
        <TableRow>
          <TableHead>Kolom</TableHead>
          <TableHead>Sebelum</TableHead>
          <TableHead>Sesudah</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {fields.map((field) => {
          const before = formatValue(log.old_values?.[field]);
          const after = formatValue(log.new_values?.[field]);
          const changed = before !== after;
          return (
            <TableRow key={field} className="bg-secondary-background">
              <TableCell className="font-heading">{field}</TableCell>
              <TableCell>
                <span className={cn(changed && VALUE_BOX, changed && "bg-danger")}>{before}</span>
              </TableCell>
              <TableCell>
                <span className={cn(changed && VALUE_BOX, changed && "bg-main")}>{after}</span>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
