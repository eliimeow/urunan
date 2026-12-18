import { FileText } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Alert } from "@/components/common/Alert";
import { LoadingState } from "@/components/common/Loading";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { openCampaignDocument } from "@/features/campaigns/api";
import { CampaignGallery } from "@/features/campaigns/components/CampaignGallery";
import { getErrorMessage } from "@/lib/errors";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { tagLabel } from "@/lib/suspension";
import type { AdminCampaignDetail, CampaignDocument } from "@/types";
import { getCampaignDetail } from "../api";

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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] grid-rows-[auto_minmax(0,1fr)] sm:max-w-3xl">
        <DialogHeader className="pr-8">
          <DialogTitle className="leading-snug">{title}</DialogTitle>
          <DialogDescription>Detail kampanye #{campaignId}</DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto pr-2">
          {error ? (
            <Alert tone="error" className="mt-0">
              {error}
            </Alert>
          ) : campaign ? (
            <CampaignBody campaign={campaign} />
          ) : (
            <LoadingState label="Memuat detail kampanye..." />
          )}
        </div>

        {actions && campaign && <DialogFooter>{actions}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

function CampaignBody({ campaign }: { campaign: AdminCampaignDetail }) {
  const { user, active_suspension: suspension } = campaign;
  const student = user?.student_profile;
  const documents = campaign.documents ?? [];
  const updates = campaign.updates ?? [];

  return (
    <div className="space-y-6">
      <StatusBadge status={campaign.status} />

      {campaign.status === "rejected" && (
        <Alert tone="error" title="Alasan penolakan">
          {campaign.rejection_reason ?? "Tidak dicatat."}
        </Alert>
      )}
      {suspension && (
        <Alert tone="error" title={`Disuspend: ${tagLabel(suspension.tag)}${suspension.is_permanent ? " (permanen)" : ""}`}>
          <p className="whitespace-pre-line">{suspension.reason}</p>
          <p>
            Oleh {suspension.admin?.name ?? "admin"} pada {formatDateTime(suspension.created_at)}
          </p>
        </Alert>
      )}

      <div className="overflow-hidden rounded-base border-2 border-border">
        <CampaignGallery campaign={campaign} />
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        <Info label="Target">{formatRupiah(campaign.target_amount)}</Info>
        <Info label="Terkumpul">
          {formatRupiah(campaign.collected_amount)} dari {campaign.donors_count} donatur
        </Info>
        <Info label="Kategori">{campaign.category?.name ?? "-"}</Info>
        <Info label="Batas waktu">{formatDate(campaign.deadline_at)}</Info>
        <Info label="Dibuat">{formatDateTime(campaign.created_at)}</Info>
        <Info label="Ditinjau">
          {campaign.reviewed_at ? `${formatDateTime(campaign.reviewed_at)} oleh ${campaign.reviewer?.name ?? "admin"}` : "Belum"}
        </Info>
      </dl>

      <Section title="Penggalang dana">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Info label="Nama">{user?.name ?? "-"}</Info>
          <Info label="Kontak">
            {user?.email}
            {user?.phone && ` • ${user.phone}`}
          </Info>
          <Info label="Kampus">{student ? [student.university, student.faculty, student.major].filter(Boolean).join(", ") : "-"}</Info>
          <Info label="NIM">{student?.nim ?? "-"}</Info>
          <Info label="Verifikasi mahasiswa">
            {student ? <StatusBadge status={student.verification_status} /> : "Belum mengajukan"}
          </Info>
        </dl>
      </Section>

      <Section title="Ringkasan">
        <p className="whitespace-pre-line break-words">{campaign.short_description}</p>
      </Section>
      <Section title="Cerita lengkap">
        <p className="whitespace-pre-line break-words">{campaign.story}</p>
      </Section>

      <Section title={`Dokumen pendukung (${documents.length})`}>
        {documents.length === 0 ? (
          <p className="text-sm">Pemilik tidak melampirkan dokumen.</p>
        ) : (
          <ul className="space-y-2">
            {documents.map((document) => (
              <DocumentRow key={document.id} document={document} />
            ))}
          </ul>
        )}
      </Section>

      {updates.length > 0 && (
        <Section title={`Kabar terbaru (${updates.length})`}>
          <ul className="space-y-2">
            {updates.map((update) => (
              <li key={update.id} className="rounded-base border-2 border-border bg-secondary-background p-3 text-sm">
                <p className="font-heading">{update.title}</p>
                <p className="text-xs">{formatDateTime(update.created_at)}</p>
                <p className="mt-1 whitespace-pre-line break-words">{update.content}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 border-b-2 border-border pb-1 text-lg">{title}</h3>
      {children}
    </section>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}

function DocumentRow({ document }: { document: CampaignDocument }) {
  const [opening, setOpening] = useState(false);

  async function open() {
    setOpening(true);
    try {
      await openCampaignDocument(document.id);
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Dokumen gagal dibuka.") });
    }
    setOpening(false);
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-base border-2 border-border bg-secondary-background p-3 text-sm">
      <span className="flex min-w-0 items-center gap-2">
        <FileText className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 break-words">
          {document.title || "Tanpa judul"} ({DOCUMENT_TYPES[document.type]})
        </span>
      </span>
      <LoadingButton size="xs" variant="neutral" loading={opening} onClick={open}>
        Buka
      </LoadingButton>
    </li>
  );
}
