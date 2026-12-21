import { FileText } from "lucide-react";
import { useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { LoadingButton } from "@/components/common/LoadingButton";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import type { CampaignDocument } from "@/types";
import { deleteCampaignDocument, openCampaignDocument } from "../../api";
import { documentTypeLabel } from "../DocumentUploadForm";
import type { CampaignActionFormProps } from "../ManagePanelForm";

interface DocumentListProps extends CampaignActionFormProps {
  documents: CampaignDocument[];
  /** Bukti hanya bisa diubah saat kampanye ditolak atau belum diajukan. */
  editable: boolean;
}

export function DocumentList({ campaignId, documents, editable, run, onSuccess }: DocumentListProps) {
  const [busy, setBusy] = useState<string | null>(null);

  async function open(document: CampaignDocument) {
    setBusy(`open-${document.id}`);
    try {
      await openCampaignDocument(document.id);
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Dokumen gagal dibuka.") });
    }
    setBusy(null);
  }

  async function remove(document: CampaignDocument) {
    const confirmed = await confirmAction({
      title: `Hapus bukti "${document.title ?? "tanpa judul"}"?`,
      description: "File akan dihapus permanen dan tidak bisa dikembalikan.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (confirmed === null) return;

    setBusy(`delete-${document.id}`);
    if (await run(() => deleteCampaignDocument(campaignId, document.id), "Gagal menghapus bukti.")) await onSuccess();
    setBusy(null);
  }

  if (documents.length === 0) return <p className="text-sm">Belum ada bukti yang diunggah.</p>;

  return (
    <div>
      <ul className="space-y-3">
        {documents.map((document) => (
          <li
            key={document.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-base border-2 border-border bg-background p-3"
          >
            <span className="flex min-w-0 flex-1 items-center gap-3">
              <FileText className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block font-heading break-words">{document.title || "Tanpa judul"}</span>
                <span className="block text-xs">
                  {documentTypeLabel(document.type)} • {formatDate(document.created_at)}
                </span>
              </span>
            </span>
            <span className="flex gap-2">
              <LoadingButton size="xs" variant="neutral" loading={busy === `open-${document.id}`} disabled={busy !== null} onClick={() => open(document)}>
                Buka
              </LoadingButton>
              {editable && (
                <LoadingButton
                  size="xs"
                  className="bg-danger"
                  loading={busy === `delete-${document.id}`}
                  disabled={busy !== null}
                  onClick={() => remove(document)}
                >
                  Hapus
                </LoadingButton>
              )}
            </span>
          </li>
        ))}
      </ul>
      {!editable && <p className="mt-3 text-xs">Bukti tidak bisa diubah setelah kampanye diajukan.</p>}
    </div>
  );
}
