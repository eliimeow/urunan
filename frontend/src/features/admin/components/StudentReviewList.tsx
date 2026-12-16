import { getStudents, reviewStudent, type StudentReviewAction } from "../api";
import { askRejectionReason } from "../askRejectionReason";
import type { PerformAction } from "../useAdminActions";
import { useAdminList } from "../useAdminList";
import { AdminList } from "./AdminList";
import { ActionButton, AdminRow } from "./AdminRow";

export function StudentReviewList({ perform }: { perform: PerformAction }) {
  const list = useAdminList(getStudents);

  async function review(id: number, action: StudentReviewAction) {
    const rejection_reason = askRejectionReason(action, "Dokumen tidak sesuai");
    const succeeded = await perform(
      () => reviewStudent(id, { action, rejection_reason }),
      `Verifikasi mahasiswa #${id} diperbarui.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <AdminList
      list={list}
      emptyText="Belum ada pengajuan verifikasi."
      renderItem={(student) => (
        <AdminRow
          key={student.id}
          title={`${student.user?.name} (${student.nim})`}
          meta={`${student.university} • ${student.major}`}
          status={student.verification_status}
        >
          <ActionButton tone="success" onClick={() => review(student.id, "approve")}>
            Approve
          </ActionButton>
          <ActionButton tone="danger" onClick={() => review(student.id, "reject")}>
            Reject
          </ActionButton>
        </AdminRow>
      )}
    />
  );
}
