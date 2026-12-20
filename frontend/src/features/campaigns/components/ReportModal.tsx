import { Flag, MessageSquareText } from "lucide-react";
import { FormEvent, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { DetailDialog, Section } from "@/components/common/DetailDialog";
import { Field } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { buttonVariants } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { REPORT_REASONS } from "@/lib/report";
import type { ReportItem } from "@/types";
import { reportCampaign } from "../api";

/** Tombol kirimnya di kaki dialog, di luar elemen form. */
const FORM_ID = "report-form";

interface ReportModalProps {
  campaignId: number;
  open: boolean;
  onClose: () => void;
}

/** Tetap terpasang saat tertutup agar isi laporan tidak hilang. */
export function ReportModal({ campaignId, open, onClose }: ReportModalProps) {
  const [reason, setReason] = useState<ReportItem["reason"]>("fraud");
  const [detail, setDetail] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      await reportCampaign(campaignId, { reason, detail });
      setDetail("");
      onClose();
      toast.add({
        type: "success",
        title: "Laporan terkirim",
        description: "Terima kasih telah membantu menjaga platform.",
      });
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim laporan."));
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <DetailDialog
      title="Laporkan Kampanye"
      description="Diperiksa tim moderasi"
      icon={Flag}
      tone="bg-danger"
      busy={sending}
      onClose={onClose}
      actions={
        <>
          <DialogClose className={buttonVariants({ variant: "neutral" })} disabled={sending}>
            Batal
          </DialogClose>
          <LoadingButton type="submit" form={FORM_ID} loading={sending} className="bg-danger">
            Kirim Laporan
          </LoadingButton>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <Alert tone="error" className="mt-0" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Section title="Isi laporan" icon={MessageSquareText} tone="bg-warning">
          <div className="space-y-4 p-4">
            <Field label="Alasan">
              <NativeSelect
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportItem["reason"])}
                className="w-full"
              >
                {REPORT_REASONS.map((item) => (
                  <NativeSelectOption key={item.value} value={item.value}>
                    {item.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Keterangan (opsional)">
              <Textarea
                rows={5}
                maxLength={2000}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="Bagian mana yang janggal? Sertakan bukti atau tautan bila ada."
              />
            </Field>
          </div>
        </Section>
      </form>
    </DetailDialog>
  );
}
