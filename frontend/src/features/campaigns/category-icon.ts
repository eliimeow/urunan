import { GraduationCap, HandHeart, HeartPulse, Home, Siren, Utensils, type LucideIcon } from "lucide-react";
import type { Category } from "@/types";

/** Nama ikon dari tabel categories. */
const ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  "heart-pulse": HeartPulse,
  siren: Siren,
  "graduation-cap": GraduationCap,
  home: Home,
};

export function categoryIcon(category: Pick<Category, "icon"> | undefined): LucideIcon {
  return ICONS[category?.icon ?? ""] ?? HandHeart;
}
