import { useCallback } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { usePagedList } from "@/hooks/usePagedList";
import { getUniversityOptions, reviewStudent, studentQueue, type StudentReviewAction, type QueueFilters } from "../api";
import type { PerformAction } from "../useAdminActions";
import { useFilterOptions } from "../useFilterOptions";
import { ActionButton, AdminRow } from "./AdminRow";
import { QueueTabs, type QueueTab } from "./QueueTabs";

const TABS: QueueTab[] = [
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada pengajuan verifikasi yang menunggu." },
  { value: "history", label: "Riwayat", statuses: "approved,rejected", empty: "Belum ada pengajuan yang diproses." },
];

export function StudentReviewList({ perform }: { perform: PerformAction }) {
  const universities = useFilterOptions(getUniversityOptions);

  return (
    <QueueTabs
      tabs={TABS}
      searchable="nama, email, NIM, kampus, jurusan"
      filter={{ label: "Filter universitas", allLabel: "Semua universitas", options: universities }}
      exportCsv={studentQueue.exportCsv}
    >
      {(view) => <StudentRows perform={perform} {...view} />}
    </QueueTabs>
  );
}

function StudentRows({ perform, filters, empty }: { perform: PerformAction; filters: QueueFilters; empty: string }) {
  const { q, status, filter } = filters;
  const fetchPage = useCallback((page: number) => studentQueue.list({ q, status, filter }, page), [q, status, filter]);
  const list = usePagedList(fetchPage);

  async function review(id: number, action: StudentReviewAction) {
    let rejection_reason: string | null = null;

    if (action === "reject") {
      const reason = await confirmAction({
        title: "Tolak verifikasi mahasiswa ini?",
        description: "Alasan penolakan akan terlihat oleh mahasiswa.",
        confirmLabel: "Tolak",
        destructive: true,
        input: { label: "Alasan penolakan", placeholder: "Dokumen tidak sesuai", maxLength: 500 },
      });
      if (reason === null) return;
      rejection_reason = reason || "Dokumen tidak sesuai";
    }

    const succeeded = await perform(
      () => reviewStudent(id, { action, rejection_reason }),
      `Verifikasi mahasiswa #${id} diperbarui.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <PagedList
      list={list}
      emptyText={empty}
      renderItem={(student) => (
        <AdminRow
          key={student.id}
          title={`${student.user?.name} (${student.nim})`}
          meta={`${student.university} • ${student.major}`}
          status={student.verification_status}
        >
          <ActionButton tone="success" hint="Setujui; mahasiswa dapat membuat kampanye" onClick={() => review(student.id, "approve")}>
            Approve
          </ActionButton>
          <ActionButton tone="danger" hint="Tolak dan tuliskan alasannya" onClick={() => review(student.id, "reject")}>
            Reject
          </ActionButton>
        </AdminRow>
      )}
    />
  );
}
