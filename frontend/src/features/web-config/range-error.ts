/** Pesan kesalahan isian angka di luar batas, atau undefined bila sesuai. */
export function rangeError(value: string, { min, max }: { min: number; max: number }): string | undefined {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? undefined : `Isi angka ${min} sampai ${max}.`;
}
