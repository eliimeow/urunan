import { useState, type FormEvent } from "react";
import { AttachmentField } from "@/components/common/AttachmentField";
import { Field, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useActionAlert } from "@/hooks/useActionAlert";
import { useFilePreview } from "@/hooks/useFilePreview";
import { resolveAssetUrl } from "@/lib/assets";
import type { User } from "@/types";
import { updateProfile } from "../api";
import { useAuth } from "../AuthProvider";

const ROLE_LABELS: Record<User["role"], string> = { donor: "Donatur", student: "Mahasiswa", admin: "Admin" };

export function ProfileForm({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const { alert, run } = useActionAlert();

  const [name, setName] = useState(user.name);
  const [nameError, setNameError] = useState<string>();
  const [avatar, setAvatar] = useState<File | null>(null);
  const preview = useFilePreview(avatar);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  const savedAvatar = removeAvatar ? null : user.avatar;
  const changed = name.trim() !== user.name || avatar !== null || removeAvatar;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError("Nama minimal 2 karakter.");
      return;
    }
    setNameError(undefined);

    setSaving(true);
    await run(async () => {
      const { message, user: updated } = await updateProfile({ name: trimmed, avatar, removeAvatar });
      updateUser(updated);
      setAvatar(null);
      setRemoveAvatar(false);
      setName(updated.name);
      return { message };
    }, "Gagal menyimpan profil.");
    setSaving(false);
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {alert}

          <div className="flex flex-wrap items-center gap-5">
            <UserAvatar name={name || user.name} src={preview ?? savedAvatar} className="size-24" />
            <div className="min-w-0 flex-1 basis-60">
              <AttachmentField
                label="Foto profil"
                maxMB={2}
                value={avatar}
                onChange={setAvatar}
                current={resolveAssetUrl(savedAvatar)}
                onRemoveCurrent={() => setRemoveAvatar(true)}
              />
            </div>
          </div>

          <TextField
            label="Nama"
            value={name}
            onChange={setName}
            error={nameError}
            maxLength={120}
            autoComplete="name"
          />

          <Field label="Email">
            <Input value={user.email} readOnly disabled />
          </Field>

          <div className="flex items-center gap-2 text-sm">
            Peran: <Badge className="bg-warning uppercase">{ROLE_LABELS[user.role]}</Badge>
          </div>

          <LoadingButton type="submit" loading={saving} disabled={!changed}>
            Simpan Perubahan
          </LoadingButton>
        </form>
      </CardContent>
    </Card>
  );
}
