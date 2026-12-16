import { FormEvent, useEffect, useState } from "react";
import { ImageField, SubmitButton, TextField } from "@/components/ui/form";
import type { RunAction } from "@/hooks/useActionFeedback";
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

const STATUS_STYLES: Record<StudentProfile["verification_status"], string> = {
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-rose-100 text-rose-800",
  pending: "bg-amber-100 text-amber-800",
};

interface StudentVerificationFormProps {
  profile: StudentProfile | null;
  run: RunAction;
  onSubmitted: () => Promise<void>;
}

export function StudentVerificationForm({ profile, run, onSubmitted }: StudentVerificationFormProps) {
  const [form, setForm] = useState(EMPTY_FORM);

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
    if (await run(() => submitStudentProfile(form), "Gagal mengirim verifikasi.")) {
      await onSubmitted();
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Verifikasi Identitas Mahasiswa</h2>
          <p className="mt-1 text-xs text-slate-500">
            Diperlukan sebelum Anda dapat membuat kampanye penggalangan dana.
          </p>
        </div>
        {profile && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${STATUS_STYLES[profile.verification_status]}`}
          >
            {profile.verification_status}
          </span>
        )}
      </div>

      {profile?.rejection_reason && (
        <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
          Alasan penolakan: {profile.rejection_reason}
        </div>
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
        <SubmitButton>
          {profile ? "Perbarui Pengajuan Verifikasi" : "Kirim Verifikasi Mahasiswa"}
        </SubmitButton>
      </form>
    </div>
  );
}
