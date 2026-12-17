import { PagedList } from "@/components/common/PagedList";
import { usePagedList } from "@/hooks/usePagedList";
import { getReports, handleReport, type ReportResult } from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, AdminRow } from "./AdminRow";

export function ReportList({ perform }: { perform: PerformAction }) {
  const list = usePagedList(getReports);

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
      emptyText="Belum ada laporan masuk."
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
