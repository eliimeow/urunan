import { Flag, Info as InfoIcon, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { PagedList } from "@/components/common/PagedList";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useFilteredList } from "@/hooks/useFilteredList";
import { formatDateTime } from "@/lib/format";
import { REPORT_REASONS } from "@/lib/report";
import type { ReportItem } from "@/types";
import { handleReport, reportQueue, type ReportResult } from "../api";
import type { ListFilters } from "@/lib/filtered-list";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, DataRow } from "@/components/common/DataRow";
import { DetailDialog, Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { ListTabs, type ListTab } from "@/components/common/ListTabs";

const TABS: ListTab[] = [
  { value: "open", label: "Menunggu", statuses: "open,investigating", empty: "Tidak ada laporan yang perlu ditindaklanjuti." },
  { value: "history", label: "Riwayat", statuses: "resolved,dismissed", empty: "Belum ada laporan yang selesai ditangani." },
];

const reasonLabel = (reason: ReportItem["reason"]): string =>
  REPORT_REASONS.find((item) => item.value === reason)?.label ?? reason;

export function ReportList({ perform }: { perform: PerformAction }) {
  return (
    <ListTabs
      tabs={TABS}
      searchable="kampanye, isi laporan, pelapor"
      filters={[{ param: "reason", label: "Filter alasan", allLabel: "Semua alasan", options: REPORT_REASONS }]}
      exportCsv={reportQueue.exportCsv}
    >
      {(view) => <ReportRows perform={perform} {...view} />}
    </ListTabs>
  );
}

function ReportRows({ perform, filters, empty }: { perform: PerformAction; filters: ListFilters; empty: string }) {
  const list = useFilteredList(reportQueue, filters);
  const [detail, setDetail] = useState<ReportItem | null>(null);

  async function handle(id: number, status: ReportResult) {
    const succeeded = await perform(
      () => handleReport(id, { status }),
      `Laporan #${id} diperbarui.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <>
      <PagedList
        list={list}
        emptyText={empty}
        renderItem={(report) => (
          <DataRow
            key={report.id}
            title={`[${reasonLabel(report.reason)}] ${report.campaign?.title}`}
            meta={report.detail || "-"}
            status={report.status}
            onOpen={() => setDetail(report)}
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
          </DataRow>
        )}
      />

      {detail && (
        <DetailDialog
          title={reasonLabel(detail.reason)}
          description={`Detail laporan #${detail.id}`}
          icon={Flag}
          tone="bg-danger"
          status={detail.status}
          onClose={() => setDetail(null)}
        >
          <Section title="Isi laporan" icon={MessageSquareText} tone="bg-warning">
            <TextBlock>{detail.detail || "Pelapor tidak menuliskan keterangan."}</TextBlock>
          </Section>
          <Section title="Informasi" icon={InfoIcon}>
            <InfoGrid>
              <Info label="Kampanye" wide>
                {detail.campaign?.title ?? "-"}
              </Info>
              <Info label="Status kampanye">{detail.campaign ? <StatusBadge status={detail.campaign.status} /> : "-"}</Info>
              <Info label="Dilaporkan">{formatDateTime(detail.created_at)}</Info>
              <Info label="Pelapor">{detail.reporter_name || "Anonim"}</Info>
              <Info label="Email pelapor">{detail.reporter_email || "-"}</Info>
            </InfoGrid>
          </Section>
        </DetailDialog>
      )}
    </>
  );
}
