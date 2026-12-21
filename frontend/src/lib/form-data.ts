/** Ubah objek menjadi FormData; nilai null, undefined, dan string kosong dilewati. Daftar berkas dikirim sebagai `kunci[]`. */
export function toFormData(values: Record<string, string | File | File[] | null | undefined>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) value.forEach((file) => formData.append(`${key}[]`, file));
    else if (value) formData.append(key, value);
  }
  return formData;
}
