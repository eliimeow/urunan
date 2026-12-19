import { useState, type FormEvent } from "react";
import { AttachmentField } from "@/components/common/AttachmentField";
import { Field } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/format";
import type { Disbursement } from "@/types";
import { processDisbursement } from "../api";
import type { PerformAction } from "../useAdminActions";

interface MarkPaidDialogProps {
  disbursement: Disbursement;
  perform: PerformAction;
  onClose: () => void;
  onSaved: () => void;
}

/** Konfirmasi dana sudah ditransfer, beserta foto bukti yang nanti dilihat pemilik kampanye. */
export function MarkPaidDialog({ disbursement, perform, onClose, onSaved }: MarkPaidDialogProps) {
  const { id, amount, bank_name, account_holder } = disbursement;
  const [note, setNote] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const saved = await perform(
      () => processDisbursement(id, { status: "processed", note: note.trim(), proof }),
      `Pencairan #${id} ditandai cair.`
    );
    setSaving(false);
    if (saved) onSaved();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tandai dana sudah cair?</DialogTitle>
          <DialogDescription>
            Pastikan {formatRupiah(amount)} sudah ditransfer ke {bank_name} a.n. {account_holder}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
          <AttachmentField label="Foto bukti pencairan (opsional)" value={proof} onChange={setProof} />
          <Field label="Catatan transfer (opsional)">
            <Textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <p className="text-xs">Foto dan catatan bisa dilihat pemilik kampanye di riwayat penarikannya.</p>
          <DialogFooter>
            <Button variant="neutral" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <LoadingButton type="submit" loading={saving}>
              Tandai Cair
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
