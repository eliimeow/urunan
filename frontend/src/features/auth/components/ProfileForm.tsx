import { AttachmentField } from "@/components/common/AttachmentField";
import { Field, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { resolveAssetUrl } from "@/lib/assets";
import type { ProfileFormState } from "../useProfileForm";

export function ProfileForm({ email, form }: { email: string; form: ProfileFormState }) {
  return (
    <Card>
      <CardContent>
        <h2 className="mb-5 text-xl">Ubah Profil</h2>
        <form onSubmit={form.handleSubmit} noValidate className="space-y-6">
          {form.alert}

          <AttachmentField
            label="Foto profil"
            maxMB={2}
            value={form.avatar}
            onChange={form.setAvatar}
            current={resolveAssetUrl(form.savedAvatar)}
            onRemoveCurrent={form.discardSavedAvatar}
          />

          <TextField
            label="Nama"
            value={form.name}
            onChange={form.setName}
            error={form.nameError}
            maxLength={120}
            autoComplete="name"
          />

          <Field label="Email">
            <Input value={email} readOnly disabled />
          </Field>

          <LoadingButton type="submit" loading={form.saving} disabled={!form.changed}>
            Simpan Perubahan
          </LoadingButton>
        </form>
      </CardContent>
    </Card>
  );
}
