import { FileText, Megaphone, Newspaper, UserRound } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Alert } from "@/components/common/Alert";
import { LoadingState } from "@/components/common/Loading";
import { StatusBadge } from "@/components/common/StatusBadge";
import { openCampaignDocument } from "@/features/campaigns/api";
import { CampaignGallery } from "@/features/campaigns/components/CampaignGallery";
import { CampaignOverviewSections, CampaignStorySections } from "@/features/campaigns/components/CampaignInfoSections";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { AdminCampaignDetail, CampaignDocument } from "@/types";
import { getCampaignDetail } from "../api";
import { DetailDialog, FileRow, Info, InfoGrid, Section, SuspensionAlert, TextBlock } from "@/components/common/DetailDialog";

const DOCUMENT_TYPES: Record<CampaignDocument["type"], string> = {
  medical: "Medis",
  receipt: "Kuitansi",
  supporting: "Pendukung",
  other: "Lainnya",
};

interface CampaignDetailDialogProps {
  campaignId: number;
  title: string;
  onClose: () => void;
  /** Tombol keputusan di kaki dialog, misalnya Approve dan Reject saat meninjau. */
  actions?: ReactNode;
}

/** Isi lengkap satu kampanye untuk admin: foto, cerita, pemilik, dokumen, dan catatan keputusan. */
export function CampaignDetailDialog({ campaignId, title, onClose, actions }: CampaignDetailDialogProps) {
  const [campaign, setCampaign] = useState<AdminCampaignDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    getCampaignDetail(campaignId)
      .then((detail) => !ignore && setCampaign(detail))
      .catch((err) => !ignore && setError(getErrorMessage(err, "Gagal memuat detail kampanye.")));
    return () => {
      ignore = true;
    };
  }, [campaignId]);

  return (
    <DetailDialog
      title={title}
      description={`Detail kampanye #${campaignId}`}
      icon={Megaphone}
      tone="bg-main"
      status={campaign?.status}
      onClose={onClose}
      actions={campaign && actions}
    >
      {error ? (
        <Alert tone="error" className="mt-0">
          {error}
        </Alert>
      ) : campaign ? (
        <CampaignBody campaign={campaign} />
      ) : (
        <LoadingState label="Memuat detail kampanye..." />
      )}
    </DetailDialog>
  );
}

function CampaignBody({ campaign }: { campaign: AdminCampaignDetail }) {
  const { user, active_suspension: suspension } = campaign;
  const student = user?.student_profile;
  const documents = campaign.documents ?? [];
  const updates = campaign.updates ?? [];

  return (
    <>
      {campaign.status === "rejected" && (
        <Alert tone="error" className="mt-0 shadow-shadow" title="Alasan penolakan">
          {campaign.rejection_reason ?? "Tidak dicatat."}
        </Alert>
      )}
      {suspension && <SuspensionAlert suspension={suspension} />}

      <div className="overflow-hidden rounded-base border-2 border-border shadow-shadow">
        <CampaignGallery campaign={campaign} />
      </div>

      <CampaignOverviewSections campaign={campaign} />

      <Section title="Penggalang dana" icon={UserRound} tone="bg-accent">
        <InfoGrid>
          <Info label="Nama">{user?.name ?? "-"}</Info>
          <Info label="Kontak">
            {user?.email}
            {user?.phone && ` • ${user.phone}`}
          </Info>
          <Info label="Kampus" wide>
            {student ? [student.university, student.faculty, student.major].filter(Boolean).join(", ") : "-"}
          </Info>
          <Info label="NIM">{student?.nim ?? "-"}</Info>
          <Info label="Verifikasi mahasiswa">
            {student ? <StatusBadge status={student.verification_status} /> : "Belum mengajukan"}
          </Info>
        </InfoGrid>
      </Section>

      <CampaignStorySections campaign={campaign} />

      <Section title={`Dokumen pendukung (${documents.length})`} icon={FileText} tone="bg-highlight">
        {documents.length === 0 ? (
          <TextBlock>Pemilik tidak melampirkan dokumen.</TextBlock>
        ) : (
          <ul className="space-y-3 p-4">
            {documents.map((document) => (
              <FileRow
                key={document.id}
                label={`${document.title || "Tanpa judul"} (${DOCUMENT_TYPES[document.type]})`}
                onOpen={() => openCampaignDocument(document.id)}
              />
            ))}
          </ul>
        )}
      </Section>

      {updates.length > 0 && (
        <Section title={`Kabar terbaru (${updates.length})`} icon={Newspaper} tone="bg-warning">
          <ul className="space-y-3 p-4">
            {updates.map((update) => (
              <li key={update.id} className="rounded-base border-2 border-border bg-background p-3 text-sm">
                <p className="font-heading">{update.title}</p>
                <p className="text-xs">{formatDateTime(update.created_at)}</p>
                <p className="mt-1 whitespace-pre-line break-words">{update.content}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
