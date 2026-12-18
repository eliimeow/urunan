import type { ReportItem } from "@/types";

/** Alasan laporan kampanye; urutannya dipakai di formulir laporan dan filter admin. */
export const REPORT_REASONS: { value: ReportItem["reason"]; label: string }[] = [
  { value: "fraud", label: "Indikasi Penipuan" },
  { value: "false_info", label: "Informasi Tidak Benar" },
  { value: "inappropriate", label: "Konten Tidak Pantas" },
  { value: "duplicate", label: "Kampanye Duplikat" },
  { value: "other", label: "Lainnya" },
];
