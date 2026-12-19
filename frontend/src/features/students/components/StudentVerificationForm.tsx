import { FormEvent, useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { AttachmentField } from "@/components/common/AttachmentField";
import { Field, SubmitButton, TextField } from "@/components/common/form";
import { Reveal } from "@/components/common/Reveal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Card, CardContent } from "@/components/ui/card";
import { useActionAlert } from "@/hooks/useActionAlert";
import { ApiError } from "@/lib/errors";
import type { StudentProfile } from "@/types";
import { submitStudentProfile, type StudentProfileInput } from "../api";
import { validateProfile, type ProfileErrors } from "../validate-profile";
import { BankCombobox } from "./BankCombobox";

const DEFAULT_ENTRY_YEAR = "2022";

const EMPTY_FORM: StudentProfileInput = {
  nim: "",
  university: "",
  faculty: "",
  major: "",
  entry_year: DEFAULT_ENTRY_YEAR,
  campus_email: "",
  bank_name: "",
  account_number: "",
  account_holder: "",
  ktm: null,
  selfie: null,
};

interface StudentVerificationFormProps {
  profile: StudentProfile | null;
  onSubmitted: () => Promise<void>;
}

export function StudentVerificationForm({ profile, onSubmitted }: StudentVerificationFormProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const { alert, run, show } = useActionAlert();

  const setField =
    <K extends keyof StudentProfileInput>(key: K) =>
    (value: StudentProfileInput[K]) => {
      setForm((current) => ({ ...current, [key]: value }));
      // Pesan kolom ini hilang begitu diperbaiki
      setErrors((current) => {
        const remaining = { ...current };
        delete remaining[key];
        return remaining;
      });
    };

  // No. rekening tidak pernah dikirim backend, jadi tidak ikut diisi ulang
  useEffect(() => {
    if (!profile) return;
    setForm((current) => ({
      ...current,
      nim: profile.nim,
      university: profile.university,
      faculty: profile.faculty || "",
      major: profile.major,
      entry_year: String(profile.entry_year || DEFAULT_ENTRY_YEAR),
      campus_email: profile.campus_email || "",
      bank_name: profile.bank_name || "",
      account_holder: profile.account_holder || "",
    }));
  }, [profile]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = validateProfile(form, !profile);
    setErrors(invalid);

    // Rinciannya tampil di bawah tiap kolom, jadi alert cukup ringkas
    const problems = Object.values(invalid);
    if (problems.length > 0) {
      show(
        "error",
        "Verifikasi gagal dikirim",
        problems.length > 1 ? `Periksa ${problems.length} kolom yang ditandai merah.` : problems[0]
      );
      return;
    }

    setSubmitting(true);
    const submitted = await run(async () => {
      try {
        return await submitStudentProfile(form);
      } catch (err) {
        if (err instanceof ApiError) setErrors(err.fieldErrors);
        throw err;
      }
    }, "Gagal mengirim verifikasi.");
    if (submitted) await onSubmitted();
    setSubmitting(false);
  }

  return (
    <Reveal className="mt-6">
      <Card>
        <CardContent>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl">Verifikasi Identitas Mahasiswa</h2>
              <p className="mt-1 text-sm">
                Diperlukan sebelum Anda dapat membuat kampanye penggalangan dana.
              </p>
            </div>
            {profile && <StatusBadge status={profile.verification_status} />}
          </div>

          {profile?.rejection_reason && (
            <Alert tone="error" title="Verifikasi ditolak">
              {profile.rejection_reason}
            </Alert>
          )}

          {!alert && profile?.verification_status === "pending" && (
            <Alert tone="info" title="Sedang ditinjau">
              Admin sedang memeriksa data Anda.
            </Alert>
          )}
          {!alert && profile?.verification_status === "approved" && (
            <Alert tone="success" title="Akun terverifikasi">
              Anda sudah bisa membuat kampanye. Mengubah data di bawah akan memulai verifikasi dari awal.
            </Alert>
          )}
          {alert}

          <form noValidate onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <TextField label="NIM" required value={form.nim} onChange={setField("nim")} error={errors.nim} />
            <TextField label="Universitas" required value={form.university} onChange={setField("university")} error={errors.university} />
            <TextField label="Fakultas" value={form.faculty} onChange={setField("faculty")} error={errors.faculty} />
            <TextField label="Program Studi" required value={form.major} onChange={setField("major")} error={errors.major} />
            <TextField label="Tahun Masuk" type="number" value={form.entry_year} onChange={setField("entry_year")} error={errors.entry_year} />
            <TextField label="Email Kampus" type="email" value={form.campus_email} onChange={setField("campus_email")} error={errors.campus_email} />
            <Field label="Nama Bank" error={errors.bank_name}>
              <BankCombobox
                value={form.bank_name}
                onChange={setField("bank_name")}
                invalid={Boolean(errors.bank_name)}
              />
            </Field>
            <TextField
              label="No. Rekening"
              required
              value={form.account_number}
              onChange={setField("account_number")}
              error={errors.account_number}
              placeholder="Nomor rekening penerima pencairan"
            />
            <TextField
              label="Nama Pemilik Rekening"
              required
              value={form.account_holder}
              onChange={setField("account_holder")}
              error={errors.account_holder}
              wrapperClassName="sm:col-span-2"
            />
            <AttachmentField label="Foto KTM" required={!profile} value={form.ktm} onChange={setField("ktm")} error={errors.ktm} />
            <AttachmentField label="Selfie dengan KTM" required={!profile} value={form.selfie} onChange={setField("selfie")} error={errors.selfie} />
            <SubmitButton loading={submitting}>
              {profile ? "Perbarui Pengajuan Verifikasi" : "Kirim Verifikasi Mahasiswa"}
            </SubmitButton>
          </form>
        </CardContent>
      </Card>
    </Reveal>
  );
}
