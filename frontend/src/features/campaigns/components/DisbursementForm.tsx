import { useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/lib/format";
import { requestDisbursement } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

export function DisbursementForm({ campaignId, run, onSuccess }: CampaignActionFormProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  async function handleSubmit() {
    const confirmed = await confirmAction({
      title: `Ajukan pencairan ${formatRupiah(Number(amount))}?`,
      description: "Dana akan dikirim ke rekening di profil mahasiswa Anda setelah diproses admin.",
      confirmLabel: "Ajukan",
    });
    if (confirmed === null) return;

    const requested = await run(
      () => requestDisbursement(campaignId, { amount: Number(amount), note: note || null }),
      "Gagal mengajukan pencairan dana."
    );
    if (!requested) return;

    setAmount("");
    setNote("");
    await onSuccess();
  }

  return (
    <ManagePanelForm
      title="Ajukan Pencairan Dana"
      submitLabel="Ajukan Pencairan"
      submitClassName="bg-info"
      onSubmit={handleSubmit}
    >
      <Input
        type="number"
        min={10000}
        required
        placeholder="Nominal (Rp)"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Input
        placeholder="Catatan penggunaan dana"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
    </ManagePanelForm>
  );
}
