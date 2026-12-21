import { Ban, Clock, Gavel, Paperclip } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AttachmentListField, PROOF_FILES } from "@/components/common/AttachmentField";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { Field } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ApiError, getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { SuspensionView } from "@/types";

/** Sama dengan AppealAttachments::MAX_FILES di backend. */
const MAX_ATTACHMENTS = 3;

interface AppealPanelProps {
  view: SuspensionView;
  /** Kirim banding, perbarui datanya, lalu kembalikan pesan suksesnya. */
  onSubmit: (message: string, attachments: File[]) => Promise<string>;
  /** Tarik banding, perbarui datanya, lalu kembalikan pesan suksesnya. */
  onWithdraw: (appealId: number) => Promise<string>;
}

/** Riwayat dan formulir banding; dipakai untuk suspend akun maupun kampanye. */
export function AppealPanel({ view, onSubmit, onWithdraw }: AppealPanelProps) {
  return (
    <section>
      <h2 className="mt-8 flex items-center gap-2 text-xl">
        <Gavel className="size-5" aria-hidden="true" /> Banding
      </h2>

      {view.appeals.length > 0 && (
        <ul className="mt-3 space-y-3">
          {view.appeals.map((appeal) => (
            <li key={appeal.id} className="rounded-base border-2 border-border bg-background p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={appeal.status} />
                <span>{formatDateTime(appeal.created_at)}</span>
              </div>
              <p className="mt-2 whitespace-pre-line">“{appeal.message}”</p>
              {appeal.attachments.length > 0 && (
                <ul className="mt-2 space-y-1" aria-label="Lampiran">
                  {appeal.attachments.map((attachment) => (
                    <li key={attachment.id} className="flex items-start gap-2">
                      <Paperclip className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 break-words">{attachment.name}</span>
                    </li>
                  ))}
                </ul>
              )}
              {appeal.admin_response && (
                <p className="mt-2 border-t-2 border-border pt-2">
                  <strong>Jawaban admin:</strong> {appeal.admin_response}
                </p>
              )}
              {appeal.status === "pending" && <WithdrawButton onWithdraw={() => onWithdraw(appeal.id)} />}
            </li>
          ))}
        </ul>
      )}

      {view.can_appeal ? <AppealForm onSubmit={onSubmit} /> : <BlockedNotice view={view} />}
    </section>
  );
}

function BlockedNotice({ view }: { view: SuspensionView }) {
  const { icon: Icon, text } = {
    permanent: { icon: Ban, text: "Suspend ini permanen, sehingga Anda tidak dapat mengajukan banding lagi." },
    pending: { icon: Clock, text: "Banding Anda sedang menunggu keputusan admin. Cek kembali halaman ini nanti." },
    cooldown: {
      icon: Clock,
      text: `Banding Anda baru saja ditolak. Anda dapat mengajukan banding lagi pada ${formatDateTime(view.appeal_available_at)}.`,
    },
    unknown: { icon: Ban, text: "Banding tidak dapat diajukan. Hubungi admin Urunan." },
  }[view.appeal_block ?? "unknown"];

  return (
    <p className="mt-4 flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {text}
    </p>
  );
}

function WithdrawButton({ onWithdraw }: { onWithdraw: () => Promise<string> }) {
  const [loading, setLoading] = useState(false);

  async function withdraw() {
    const confirmed = await confirmAction({
      title: "Tarik banding ini?",
      description: "Banding dibatalkan dan Anda bisa mengajukannya lagi dengan penjelasan baru.",
      confirmLabel: "Tarik Banding",
      destructive: true,
    });
    if (confirmed === null) return;

    setLoading(true);
    try {
      toast.add({ type: "success", title: "Berhasil", description: await onWithdraw() });
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal menarik banding.") });
    }
    setLoading(false);
  }

  return (
    <LoadingButton variant="neutral" size="xs" className="mt-3" loading={loading} onClick={withdraw}>
      Tarik Banding
    </LoadingButton>
  );
}

function AppealForm({ onSubmit }: Pick<AppealPanelProps, "onSubmit">) {
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fieldError, setFieldError] = useState<string>();
  const [filesError, setFilesError] = useState<string>();
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (message.trim().length < 10) {
      setFieldError("Alasan banding minimal 10 karakter.");
      return;
    }
    setFieldError(undefined);
    setFilesError(undefined);

    setSending(true);
    try {
      toast.add({ type: "success", title: "Berhasil", description: await onSubmit(message.trim(), files) });
      setMessage("");
      setFiles([]);
    } catch (err) {
      const fieldErrors = err instanceof ApiError ? err.fieldErrors : {};
      // Kunci error lampiran bisa "attachments" atau "attachments.0"
      const attachmentError = Object.entries(fieldErrors).find(([field]) => field.startsWith("attachments"))?.[1];
      setFilesError(attachmentError);
      setFieldError(fieldErrors.message ?? (attachmentError ? undefined : getErrorMessage(err, "Gagal mengajukan banding.")));
    }
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
      <Field label="Jelaskan mengapa suspend ini perlu ditinjau" error={fieldError}>
        <Textarea
          rows={5}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Sampaikan penjelasan dan bukti yang mendukung..."
          aria-invalid={Boolean(fieldError)}
        />
      </Field>
      <AttachmentListField
        {...PROOF_FILES}
        label={`Lampiran (opsional, maks. ${MAX_ATTACHMENTS} berkas)`}
        maxFiles={MAX_ATTACHMENTS}
        value={files}
        onChange={setFiles}
        error={filesError}
      />
      <LoadingButton type="submit" loading={sending}>
        Ajukan Banding
      </LoadingButton>
    </form>
  );
}
