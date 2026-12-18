import { useCallback } from "react";
import { PagedList } from "@/components/common/PagedList";
import { usePagedList } from "@/hooks/usePagedList";
import { getReports, handleReport, type ReportResult } from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, AdminRow } from "./AdminRow";
import { QueueTabs, type QueueTab } from "./QueueTabs";

const TABS: QueueTab[] = [
  { value: "open", label: "Menunggu", statuses: "open,investigating", empty: "Tidak ada laporan yang perlu ditindaklanjuti." },
  { value: "history", label: "Riwayat", statuses: "resolved,dismissed", empty: "Belum ada laporan yang selesai ditangani." },
];

export function ReportList({ perform }: { perform: PerformAction }) {
  return (
    <QueueTabs tabs={TABS}>
      {(tab) => <ReportRows perform={perform} statuses={tab.statuses} empty={tab.empty} />}
    </QueueTabs>
  );
}

function ReportRows({ perform, statuses, empty }: { perform: PerformAction; statuses: string; empty: string }) {
  const fetchPage = useCallback((page: number) => getReports(statuses, page), [statuses]);
  const list = usePagedList(fetchPage);

  async function handle(id: number, status: ReportResult) {
    const succeeded = await perform(
      () => handleReport(id, { status }),
      `Laporan #${id} diperbarui.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <PagedList
      list={list}
      emptyText={empty}
      renderItem={(report) => (
        <AdminRow
          key={report.id}
          title={`[${report.reason}] ${report.campaign?.title}`}
          meta={report.detail || "-"}
          status={report.status}
        >
          <ActionButton tone="warning" hint="Tandai sedang diselidiki" onClick={() => handle(report.id, "investigating")}>
            Investigasi
          </ActionButton>
          <ActionButton tone="success" hint="Laporan sudah ditangani" onClick={() => handle(report.id, "resolved")}>
            Selesai
          </ActionButton>
          <ActionButton tone="neutral" hint="Laporan tidak perlu ditindaklanjuti" onClick={() => handle(report.id, "dismissed")}>
            Abaikan
          </ActionButton>
        </AdminRow>
      )}
    />
  );
}
