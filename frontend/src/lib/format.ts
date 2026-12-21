export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value || 0);
}

/** Angka singkat untuk sumbu grafik, misalnya "500 rb" atau "1,05 jt". */
export function formatCompact(value: number): string {
  return new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 2 }).format(value);
}

/** Ukuran berkas, misalnya "340 KB" atau "2,4 MB". */
export function formatFileSize(bytes: number): string {
  const kb = bytes / 1024;
  const [size, unit] = kb < 1000 ? [Math.max(1, Math.round(kb)), "KB"] : [kb / 1024, "MB"];
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(size)} ${unit}`;
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Tanggal lengkap dengan harinya, misalnya "Senin, 3 Maret 2026". */
export function formatFullDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function daysRemaining(deadlineAt: string): number {
  const diff = new Date(deadlineAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function formatDateTime(dateStr: string | null | undefined, withSeconds = false): string {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
  });
}

/** Waktu relatif, misalnya "5 menit yang lalu". Lebih dari seminggu ditulis sebagai tanggal. */
export function formatTimeAgo(dateStr: string): string {
  const minutes = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60_000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit yang lalu`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} jam yang lalu`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / (60 * 24))} hari yang lalu`;
  return formatDate(dateStr);
}
