import { useState, type FormEvent } from "react";
import { Alert } from "@/components/common/Alert";
import { Field } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ApiError, getErrorMessage } from "@/lib/errors";
import { SUSPENSION_TAGS } from "@/lib/suspension";
import type { AdminUser, SuspensionTag } from "@/types";
import { suspendUser } from "../api";

interface SuspendDialogProps {
  user: AdminUser;
  onClose: () => void;
  onSuspended: () => void;
}

/** Form suspend: tag dan pesan wajib, karena pengguna akan membacanya saat mencoba masuk. */
export function SuspendDialog({ user, onClose, onSuspended }: SuspendDialogProps) {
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
      setReasonError("Pesan untuk pengguna minimal 5 karakter.");
      return;
    }
    setReasonError(undefined);

    setSaving(true);
    try {
      const { message } = await suspendUser(user.id, { tag, reason: reason.trim(), is_permanent: permanent });
      toast.add({ type: "success", title: "Berhasil", description: message });
      onSuspended();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors.reason) setReasonError(err.fieldErrors.reason);
      else setError(getErrorMessage(err, "Gagal menyuspend pengguna."));
    }
    setSaving(false);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Suspend {user.name}</DialogTitle>
          <DialogDescription>
            Pengguna langsung keluar dari semua sesi. Saat mencoba masuk, ia akan melihat tag, pesan Anda, dan nama Anda sebagai admin.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <Alert tone="error" className="mt-0">
              {error}
            </Alert>
          )}

          <Field label="Tag pelanggaran">
            <NativeSelect value={tag} onChange={(e) => setTag(e.target.value as SuspensionTag)} className="w-full">
              {SUSPENSION_TAGS.map((item) => (
                <NativeSelectOption key={item.value} value={item.value}>
                  {item.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <Field label="Pesan untuk pengguna" error={reasonError}>
            <Textarea
              rows={4}
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Jelaskan pelanggaran yang dilakukan..."
              aria-invalid={Boolean(reasonError)}
            />
          </Field>

          <label className="flex items-start gap-3 text-sm">
            <Checkbox checked={permanent} onCheckedChange={(checked) => setPermanent(checked === true)} className="mt-0.5" />
            <span>
              Suspend permanen
              <span className="block text-xs">Pengguna tidak dapat mengajukan banding sama sekali.</span>
            </span>
          </label>

          <DialogFooter>
            <Button type="button" variant="neutral" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <LoadingButton type="submit" loading={saving} className="bg-danger">
              Suspend
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
