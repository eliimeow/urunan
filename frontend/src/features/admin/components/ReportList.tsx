import { getReports, handleReport, type ReportResult } from "../api";
import type { PerformAction } from "../useAdminActions";
import { useAdminList } from "../useAdminList";
import { AdminList } from "./AdminList";
import { ActionButton, AdminRow } from "./AdminRow";

export function ReportList({ perform }: { perform: PerformAction }) {
  const list = useAdminList(getReports);

  async function handle(id: number, status: ReportResult) {
    const succeeded = await perform(
      () => handleReport(id, { status }),
      `Laporan #${id} diperbarui.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <AdminList
      list={list}
      emptyText="Belum ada laporan masuk."
      renderItem={(report) => (
        <AdminRow
          key={report.id}
          title={`[${report.reason}] ${report.campaign?.title}`}
          meta={report.detail || "-"}
          status={report.status}
        >
          <ActionButton tone="plain" onClick={() => handle(report.id, "investigating")}>
            Investigasi
          </ActionButton>
          <ActionButton tone="success" onClick={() => handle(report.id, "resolved")}>
            Selesai
          </ActionButton>
          <ActionButton tone="muted" onClick={() => handle(report.id, "dismissed")}>
            Abaikan
          </ActionButton>
        </AdminRow>
      )}
    />
  );
}
