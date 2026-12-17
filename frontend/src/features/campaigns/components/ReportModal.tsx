import { FormEvent, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import type { ReportItem } from "@/types";
import { reportCampaign } from "../api";

const REASONS: { value: ReportItem["reason"]; label: string }[] = [
  { value: "fraud", label: "Indikasi Penipuan" },
  { value: "false_info", label: "Informasi Tidak Benar" },
  { value: "inappropriate", label: "Konten Tidak Pantas" },
  { value: "duplicate", label: "Kampanye Duplikat" },
  { value: "other", label: "Lainnya" },
];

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

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Laporkan Kampanye</DialogTitle>
          <DialogDescription>
            Jika Anda menemukan kejanggalan, sampaikan kepada tim moderasi kami.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <NativeSelect
            aria-label="Alasan laporan"
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportItem["reason"])}
            className="w-full"
          >
            {REASONS.map((item) => (
              <NativeSelectOption key={item.value} value={item.value}>
                {item.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Textarea
            aria-label="Detail laporan"
            rows={3}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Jelaskan detail laporan Anda..."
          />
          {error && (
            <Alert tone="error" onDismiss={() => setError(null)}>
              {error}
            </Alert>
          )}
          <DialogFooter>
            <Button variant="neutral" onClick={onClose}>
              Tutup
            </Button>
            <LoadingButton type="submit" loading={sending} className="bg-danger">
              Kirim Laporan
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
