/** Ubah objek menjadi FormData; nilai null, undefined, dan string kosong dilewati. */
export function toFormData(values: Record<string, string | File | null | undefined>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value) formData.append(key, value);
  }
  return formData;
}
