import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { usePagedList } from "@/hooks/usePagedList";
import { getStudents, reviewStudent, type StudentReviewAction } from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, AdminRow } from "./AdminRow";

export function StudentReviewList({ perform }: { perform: PerformAction }) {
  const list = usePagedList(getStudents);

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
      emptyText="Belum ada pengajuan verifikasi."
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
