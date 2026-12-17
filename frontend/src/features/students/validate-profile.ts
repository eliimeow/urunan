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
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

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

  for (const [field, label] of PHOTOS) {
    const photo = form[field];
    if (!photo) {
      if (photosRequired) errors[field] = `${label} wajib diisi.`;
    } else if (!photo.type.startsWith("image/")) {
      errors[field] = `${label} harus berupa gambar JPG atau PNG.`;
    } else if (photo.size > MAX_PHOTO_BYTES) {
      errors[field] = `${label} maksimal 4 MB.`;
    }
  }

  return errors;
}
