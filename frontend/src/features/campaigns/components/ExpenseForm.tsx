import { useState } from "react";
import { AttachmentField } from "@/components/common/AttachmentField";
import { DatePicker } from "@/components/common/DatePicker";
import { TextField } from "@/components/common/form";
import { addCampaignExpense } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

interface ExpenseFormProps extends CampaignActionFormProps {
  /** Dana cair yang belum dicatat pemakaiannya. */
  remaining: number;
}

export function ExpenseForm({ campaignId, remaining, run, onSuccess }: ExpenseFormProps) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [spentOn, setSpentOn] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [dateMissing, setDateMissing] = useState(false);

  async function handleSubmit() {
    // Pemilih tanggal berupa tombol, jadi tidak ikut diperiksa browser
    setDateMissing(!spentOn);
    if (!spentOn) return;

    const saved = await run(
      () => addCampaignExpense(campaignId, { title, amount, spent_on: spentOn, receipt }),
      "Gagal mencatat pemakaian dana."
    );
    if (!saved) return;

    setTitle("");
    setAmount("");
    setSpentOn("");
    setReceipt(null);
    await onSuccess();
  }

  return (
    <ManagePanelForm title="Catat Pemakaian" submitLabel="Simpan Catatan" onSubmit={handleSubmit}>
      <TextField label="Dipakai untuk" required maxLength={160} placeholder="Misalnya obat dan rawat jalan" value={title} onChange={setTitle} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Nominal (Rp)" type="number" required min={1} max={remaining} value={amount} onChange={setAmount} />
        <DatePicker
          label="Tanggal"
          value={spentOn}
          onChange={(value) => {
            setSpentOn(value);
            setDateMissing(false);
          }}
          maxDate={new Date()}
          error={dateMissing ? "Pilih tanggal pemakaiannya." : undefined}
        />
      </div>
      <AttachmentField label="Foto nota (opsional)" value={receipt} onChange={setReceipt} />
      <p className="text-xs">Nota bisa dilihat semua orang. Tutupi alamat, nomor telepon, dan nomor rekening sebelum mengunggahnya.</p>
    </ManagePanelForm>
  );
}
