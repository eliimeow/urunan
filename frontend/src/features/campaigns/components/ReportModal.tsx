import { FormEvent, useState } from "react";
import { inputClass } from "@/components/ui/form";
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
  const [status, setStatus] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    try {
      await reportCampaign(campaignId, { reason, detail });
      setStatus("Laporan terkirim. Terima kasih telah membantu menjaga platform.");
      setDetail("");
    } catch (err) {
      setStatus(getErrorMessage(err, "Gagal mengirim laporan."));
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-bold text-slate-900">Laporkan Kampanye</h3>
        <p className="mt-1 text-xs text-slate-500">
          Jika Anda menemukan kejanggalan, sampaikan kepada tim moderasi kami.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportItem["reason"])}
            className={inputClass}
          >
            {REASONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <textarea
            rows={3}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Jelaskan detail laporan Anda..."
            className={inputClass}
          />
          {status && <p className="text-xs font-medium text-emerald-700">{status}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Tutup
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Kirim Laporan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
