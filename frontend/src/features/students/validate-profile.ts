import type { StudentProfileInput } from "./api";

export type ProfileErrors = Partial<Record<keyof StudentProfileInput, string>>;

const REQUIRED_TEXT: [keyof StudentProfileInput, string][] = [
  ["nim", "NIM"],
  ["university", "Universitas"],
  ["major", "Program Studi"],
  ["bank_name", "Nama Bank"],
  ["account_number", "No. Rekening"],
  ["account_holder", "Nama Pemilik Rekening"],
];
const PHOTOS: ["ktm" | "selfie", string][] = [
  ["ktm", "Foto KTM"],
  ["selfie", "Selfie dengan KTM"],
];

/** Kumpulkan semua kekurangan sekaligus. Aturannya mengikuti SubmitStudentProfileRequest (backend). */
export function validateProfile(form: StudentProfileInput, photosRequired: boolean): ProfileErrors {
  const errors: ProfileErrors = {};

  for (const [field, label] of REQUIRED_TEXT) {
    if (!String(form[field] ?? "").trim()) errors[field] = `${label} wajib diisi.`;
  }

  const year = Number(form.entry_year);
  if (
    form.entry_year &&
    (!Number.isInteger(year) || year < 1990 || year > new Date().getFullYear() + 1)
  ) {
    errors.entry_year = "Tahun Masuk tidak valid.";
  }

  if (form.campus_email && !/^\S+@\S+\.\S+$/.test(form.campus_email)) {
    errors.campus_email = "Format Email Kampus tidak valid.";
  }

  // Jenis dan ukuran fotonya sudah diperiksa AttachmentField saat dipilih
  for (const [field, label] of PHOTOS) {
    if (photosRequired && !form[field]) errors[field] = `${label} wajib diisi.`;
  }

  return errors;
}
