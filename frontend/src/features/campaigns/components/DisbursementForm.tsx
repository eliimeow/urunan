import { useState } from "react";
import { Input } from "@/components/ui/input";
import { requestDisbursement } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

export function DisbursementForm({ campaignId, run, onSuccess }: CampaignActionFormProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  async function handleSubmit() {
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
