import type { SuspensionTag } from "@/types";

/** Tag alasan suspend; urutannya dipakai di pilihan formulir admin. */
export const SUSPENSION_TAGS: { value: SuspensionTag; label: string }[] = [
  { value: "scam", label: "Scam / Penipuan" },
  { value: "abuse", label: "Abuse / Penyalahgunaan" },
  { value: "spam", label: "Spam" },
  { value: "fake_identity", label: "Identitas Palsu" },
  { value: "harassment", label: "Pelecehan" },
  { value: "other", label: "Lainnya" },
];

export const tagLabel = (tag: SuspensionTag): string => SUSPENSION_TAGS.find((item) => item.value === tag)?.label ?? tag;
