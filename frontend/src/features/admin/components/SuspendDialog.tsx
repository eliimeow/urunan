import { useState, type FormEvent } from "react";
import { Alert } from "@/components/common/Alert";
import { ConfirmActions, ConfirmShell } from "@/components/common/ConfirmShell";
import { Field } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { SelectInput } from "@/components/common/SelectInput";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ApiError, getErrorMessage } from "@/lib/errors";
import { SUSPENSION_TAGS } from "@/lib/suspension";
import type { SuspensionTag } from "@/types";

interface SuspendInput {
  tag: SuspensionTag;
  reason: string;
  is_permanent: boolean;
}

interface SuspendDialogProps {
  /** Nama pengguna atau judul kampanye. */
  name: string;
  description: string;
  /** Penerima pesan, misalnya "pengguna" atau "pemilik kampanye". */
  recipient: string;
  /** Tampilkan pilihan untuk langsung men-suspend permanen. */
  allowPermanent?: boolean;
  suspend: (input: SuspendInput) => Promise<{ message: string }>;
  onClose: () => void;
  onSuspended: () => void;
}

/** Form suspend akun atau kampanye. Tag dan pesan wajib, karena penerimanya akan membacanya. */
export function SuspendDialog({ name, description, recipient, allowPermanent = false, suspend, onClose, onSuspended }: SuspendDialogProps) {
  // Induk melepas dialog ini di onClose dan onSuspended, jadi keduanya menunggu animasi tutup selesai
  const [open, setOpen] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [tag, setTag] = useState<SuspensionTag>("scam");
  const [reason, setReason] = useState("");
  const [permanent, setPermanent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (reason.trim().length < 5) {
      setReasonError(`Pesan untuk ${recipient} minimal 5 karakter.`);
      return;
    }
    setReasonError(undefined);

    setSaving(true);
    try {
      const { message } = await suspend({ tag, reason: reason.trim(), is_permanent: permanent });
      toast.add({ type: "success", title: "Berhasil", description: message });
      setConfirmed(true);
      setOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors.reason) setReasonError(err.fieldErrors.reason);
      else setError(getErrorMessage(err, "Gagal melakukan suspend."));
    }
    setSaving(false);
  }

  return (
    <ConfirmShell
      open={open}
      onOpenChange={(next) => !saving && setOpen(next)}
      onClosed={confirmed ? onSuspended : onClose}
      tone="danger"
      confirmed={confirmed}
      title={`Suspend ${name}?`}
      description={description}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <Alert tone="error" className="mt-0">
            {error}
          </Alert>
        )}

        <Field label="Tag pelanggaran">
          <SelectInput options={SUSPENSION_TAGS} value={tag} onChange={setTag} />
        </Field>

        <Field label={`Pesan untuk ${recipient}`} error={reasonError}>
          <Textarea
            rows={4}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Jelaskan pelanggaran yang dilakukan..."
            aria-invalid={Boolean(reasonError)}
          />
        </Field>

        {allowPermanent && (
          <label className="flex items-start gap-3 text-sm">
            <Checkbox checked={permanent} onCheckedChange={(checked) => setPermanent(checked === true)} className="mt-0.5" />
            <span>
              Suspend permanen
              <span className="block text-xs">Pengguna tidak dapat mengajukan banding sama sekali.</span>
            </span>
          </label>
        )}

        <ConfirmActions>
          <Button data-choice="no" type="button" variant="neutral" onClick={() => setOpen(false)} disabled={saving}>
            Batal
          </Button>
          <LoadingButton data-choice="yes" type="submit" loading={saving} className="bg-danger">
            Suspend
          </LoadingButton>
        </ConfirmActions>
      </form>
    </ConfirmShell>
  );
}
