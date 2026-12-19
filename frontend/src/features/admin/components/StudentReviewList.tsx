import { Contact, FileText, GraduationCap, University } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { useFilteredList } from "@/hooks/useFilteredList";
import { formatDateTime } from "@/lib/format";
import type { StudentProfile } from "@/types";
import {
  getUniversityOptions,
  openStudentDocument,
  reviewStudent,
  studentQueue,
  type StudentReviewAction,
} from "../api";
import type { ListFilters } from "@/lib/filtered-list";
import type { PerformAction } from "../useAdminActions";
import { useFilterOptions } from "@/hooks/useFilterOptions";
import { ActionButton, DataRow } from "@/components/common/DataRow";
import { DetailDialog, FileRow, Info, InfoGrid, Section } from "@/components/common/DetailDialog";
import { ListTabs, type ListTab } from "@/components/common/ListTabs";

const TABS: ListTab[] = [
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada pengajuan verifikasi yang menunggu." },
  { value: "history", label: "Riwayat", statuses: "approved,rejected", empty: "Belum ada pengajuan yang diproses." },
];

export function StudentReviewList({ perform }: { perform: PerformAction }) {
  const universities = useFilterOptions(getUniversityOptions);

  return (
    <ListTabs
      tabs={TABS}
      searchable="nama, email, NIM, kampus, jurusan"
      filters={[{ param: "university", label: "Filter universitas", allLabel: "Semua universitas", options: universities }]}
      exportCsv={studentQueue.exportCsv}
    >
      {(view) => <StudentRows perform={perform} {...view} />}
    </ListTabs>
  );
}

function StudentRows({ perform, filters, empty }: { perform: PerformAction; filters: ListFilters; empty: string }) {
  const list = useFilteredList(studentQueue, filters);
  const [detail, setDetail] = useState<StudentProfile | null>(null);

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
    <>
      <PagedList
        list={list}
        emptyText={empty}
        renderItem={(student) => (
          <DataRow
            key={student.id}
            title={`${student.user?.name} (${student.nim})`}
            meta={`${student.university} • ${student.major}`}
            status={student.verification_status}
            onOpen={() => setDetail(student)}
          >
            <ActionButton tone="success" hint="Setujui; mahasiswa dapat membuat kampanye" onClick={() => review(student.id, "approve")}>
              Approve
            </ActionButton>
            <ActionButton tone="danger" hint="Tolak dan tuliskan alasannya" onClick={() => review(student.id, "reject")}>
              Reject
            </ActionButton>
          </DataRow>
        )}
      />

      {detail && (
        <DetailDialog
          title={detail.user?.name ?? detail.nim}
          description={`Detail verifikasi mahasiswa #${detail.id}`}
          icon={GraduationCap}
          tone="bg-warning"
          status={detail.verification_status}
          onClose={() => setDetail(null)}
        >
          {detail.verification_status === "rejected" && (
            <Alert tone="error" className="mt-0 shadow-shadow" title="Alasan penolakan">
              {detail.rejection_reason ?? "Tidak dicatat."}
            </Alert>
          )}
          <Section title="Data kampus" icon={University} tone="bg-info">
            <InfoGrid>
              <Info label="NIM">{detail.nim}</Info>
              <Info label="Angkatan">{detail.entry_year ?? "-"}</Info>
              <Info label="Universitas" wide>
                {detail.university}
              </Info>
              <Info label="Fakultas">{detail.faculty || "-"}</Info>
              <Info label="Jurusan">{detail.major}</Info>
            </InfoGrid>
          </Section>
          <Section title="Kontak & rekening" icon={Contact}>
            <InfoGrid>
              <Info label="Email akun">{detail.user?.email ?? "-"}</Info>
              <Info label="Email kampus">{detail.campus_email || "-"}</Info>
              <Info label="Nomor HP">{detail.user?.phone || "-"}</Info>
              <Info label="Rekening">
                {detail.bank_name ? `${detail.bank_name} a.n. ${detail.account_holder ?? "-"}` : "-"}
              </Info>
              <Info label="Ditinjau" wide>
                {detail.reviewed_at ? formatDateTime(detail.reviewed_at) : "Belum"}
              </Info>
            </InfoGrid>
          </Section>
          <Section title="Dokumen" icon={FileText} tone="bg-highlight">
            <ul className="space-y-3 p-4">
              <FileRow label="Kartu Tanda Mahasiswa (KTM)" onOpen={() => openStudentDocument(detail.id, "ktm")} />
              <FileRow label="Foto selfie" onOpen={() => openStudentDocument(detail.id, "selfie")} />
            </ul>
          </Section>
        </DetailDialog>
      )}
    </>
  );
}
