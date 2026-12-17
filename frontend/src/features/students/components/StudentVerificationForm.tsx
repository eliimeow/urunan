import { FormEvent, useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { ImageField, SubmitButton, TextField } from "@/components/common/form";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Card, CardContent } from "@/components/ui/card";
import type { RunAction } from "@/lib/run-action";
import type { StudentProfile } from "@/types";
import { submitStudentProfile, type StudentProfileInput } from "../api";

const DEFAULT_ENTRY_YEAR = "2022";
const DEFAULT_BANK = "BCA";

const EMPTY_FORM: StudentProfileInput = {
  nim: "",
  university: "",
  faculty: "",
  major: "",
  entry_year: DEFAULT_ENTRY_YEAR,
  campus_email: "",
  bank_name: DEFAULT_BANK,
  account_number: "",
  account_holder: "",
  ktm: null,
  selfie: null,
};

interface StudentVerificationFormProps {
  profile: StudentProfile | null;
  run: RunAction;
  onSubmitted: () => Promise<void>;
}

export function StudentVerificationForm({ profile, run, onSubmitted }: StudentVerificationFormProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const setField =
    <K extends keyof StudentProfileInput>(key: K) =>
    (value: StudentProfileInput[K]) =>
      setForm((current) => ({ ...current, [key]: value }));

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
      bank_name: profile.bank_name || DEFAULT_BANK,
      account_holder: profile.account_holder || "",
    }));
  }, [profile]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    if (await run(() => submitStudentProfile(form), "Gagal mengirim verifikasi.")) {
      await onSubmitted();
    }
    setSubmitting(false);
  }

  return (
    <Card className="mt-6">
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
          <Alert tone="error">Alasan penolakan: {profile.rejection_reason}</Alert>
        )}

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField label="NIM" required value={form.nim} onChange={setField("nim")} />
          <TextField label="Universitas" required value={form.university} onChange={setField("university")} />
          <TextField label="Fakultas" value={form.faculty} onChange={setField("faculty")} />
          <TextField label="Program Studi" required value={form.major} onChange={setField("major")} />
          <TextField label="Tahun Masuk" type="number" value={form.entry_year} onChange={setField("entry_year")} />
          <TextField label="Email Kampus" type="email" value={form.campus_email} onChange={setField("campus_email")} />
          <TextField
            label="Nama Bank"
            required
            value={form.bank_name}
            onChange={setField("bank_name")}
            placeholder="BCA / BRI / BNI / Mandiri"
          />
          <TextField
            label="No. Rekening"
            required
            value={form.account_number}
            onChange={setField("account_number")}
            placeholder="Nomor rekening penerima pencairan"
          />
          <TextField
            label="Nama Pemilik Rekening"
            required
            value={form.account_holder}
            onChange={setField("account_holder")}
            wrapperClassName="sm:col-span-2"
          />
          <ImageField label="Foto KTM (JPG/PNG)" required={!profile} onChange={setField("ktm")} />
          <ImageField label="Selfie dengan KTM" required={!profile} onChange={setField("selfie")} />
          <SubmitButton loading={submitting}>
            {profile ? "Perbarui Pengajuan Verifikasi" : "Kirim Verifikasi Mahasiswa"}
          </SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}
