import { useState, type FormEvent } from "react";
import { AttachmentField } from "@/components/common/AttachmentField";
import { ConfirmActions, ConfirmShell } from "@/components/common/ConfirmShell";
import { Field } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useActionAlert } from "@/hooks/useActionAlert";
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
  // Induk melepas dialog ini di onClose dan onSaved, jadi keduanya menunggu animasi tutup selesai
  const [open, setOpen] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  /** Berapa kali dikirim tanpa foto; dipakai sebagai key agar getarannya terulang di setiap percobaan. */
  const [attempts, setAttempts] = useState(0);
  const { alert, show } = useActionAlert();
  const missingProof = attempts > 0 && !proof;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!proof) {
      setAttempts(attempts + 1);
      show("error", "Bukti belum dilampirkan", "Unggah foto bukti pencairan sebelum menandai dana cair.");
      return;
    }
    setSaving(true);
    const saved = await perform(
      () => processDisbursement(id, { status: "processed", note: note.trim(), proof }),
      `Pencairan #${id} ditandai cair.`
    );
    setSaving(false);
    if (saved) {
      setConfirmed(true);
      setOpen(false);
    }
  }

  return (
    <ConfirmShell
      open={open}
      onOpenChange={(next) => !saving && setOpen(next)}
      onClosed={confirmed ? onSaved : onClose}
      tone="question"
      confirmed={confirmed}
      title="Tandai dana sudah cair?"
      description={`Pastikan ${formatRupiah(amount)} sudah ditransfer ke ${bank_name} a.n. ${account_holder}.`}
    >
      <form onSubmit={handleSubmit} noValidate className="min-w-0 space-y-4">
        {missingProof && (
          <div key={attempts} className="alert-shake">
            {alert}
          </div>
        )}
        <AttachmentField
          label="Foto bukti pencairan"
          required
          value={proof}
          onChange={setProof}
          error={missingProof ? "Foto bukti wajib diunggah." : undefined}
        />
        <Field label="Catatan transfer (opsional)">
          <Textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <p className="text-xs">Foto dan catatan bisa dilihat pemilik kampanye di riwayat penarikannya.</p>
        <ConfirmActions>
          <Button data-choice="no" variant="neutral" onClick={() => setOpen(false)} disabled={saving}>
            Batal
          </Button>
          <LoadingButton data-choice="yes" type="submit" loading={saving}>
            Tandai Cair
          </LoadingButton>
        </ConfirmActions>
      </form>
    </ConfirmShell>
  );
}
