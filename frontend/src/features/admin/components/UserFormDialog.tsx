import { useState, type FormEvent } from "react";
import { Alert } from "@/components/common/Alert";
import { Field, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { ApiError, getErrorMessage } from "@/lib/errors";
import type { AdminUser, UserInput } from "@/types";
import { createUser, updateUser } from "../api";

export const ROLE_LABELS: Record<AdminUser["role"], string> = {
  donor: "Donatur",
  student: "Mahasiswa",
  admin: "Admin",
};

interface UserFormDialogProps {
  /** Pengguna yang diubah; null untuk membuat pengguna baru. */
  user: AdminUser | null;
  /** Akun yang sedang login: peran dan status aktifnya tidak boleh diubah sendiri. */
  currentUserId: number;
  onClose: () => void;
  onSaved: () => void;
}

/** Form tambah/ubah pengguna. Isi form dibuat ulang tiap dibuka, karena pemanggil memasangnya dengan `key`. */
export function UserFormDialog({ user, currentUserId, onClose, onSaved }: UserFormDialogProps) {
  const editing = user !== null;
  const isSelf = user?.id === currentUserId;

  const [form, setForm] = useState<UserInput>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    role: user?.role ?? "donor",
    is_active: user?.is_active ?? true,
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof UserInput>(key: K, value: UserInput[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  function validate() {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Nama minimal 2 karakter.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Format email tidak valid.";
    if (!editing && form.password.length < 8) next.password = "Password minimal 8 karakter.";
    if (editing && form.password && form.password.length < 8) next.password = "Password minimal 8 karakter.";
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clientErrors = validate();
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    const payload = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    setSaving(true);
    try {
      const { message } = editing ? await updateUser(user.id, payload) : await createUser(payload);
      toast.add({ type: "success", title: "Berhasil", description: message });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors);
      } else {
        setFormError(getErrorMessage(err, "Gagal menyimpan pengguna."));
      }
    }
    setSaving(false);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah Pengguna" : "Tambah Pengguna"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Kosongkan password bila tidak ingin mengubahnya."
              : "Akun yang dibuat admin langsung terverifikasi."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert tone="error" className="mt-0">
              {formError}
            </Alert>
          )}

          <TextField label="Nama" value={form.name} onChange={(v) => set("name", v)} error={errors.name} maxLength={120} autoComplete="off" />
          <TextField label="Email" type="email" value={form.email} onChange={(v) => set("email", v)} error={errors.email} maxLength={190} autoComplete="off" />
          <TextField label="No. Telepon (opsional)" value={form.phone} onChange={(v) => set("phone", v)} error={errors.phone} maxLength={20} />
          <TextField
            label={editing ? "Password Baru (opsional)" : "Password"}
            type="password"
            value={form.password}
            onChange={(v) => set("password", v)}
            error={errors.password}
            maxLength={100}
            autoComplete="new-password"
          />

          <Field label="Peran" error={errors.role}>
            <NativeSelect
              value={form.role}
              onChange={(e) => set("role", e.target.value as UserInput["role"])}
              disabled={isSelf}
              className="w-full"
            >
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={form.is_active} onCheckedChange={(checked) => set("is_active", checked === true)} disabled={isSelf} />
            Akun aktif
          </label>
          {isSelf && <p className="text-xs">Peran dan status akun Anda sendiri tidak dapat diubah di sini.</p>}

          <DialogFooter>
            <Button type="button" variant="neutral" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <LoadingButton type="submit" loading={saving}>
              {editing ? "Simpan" : "Tambah"}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
