import {
  BookOpen,
  Bus,
  GraduationCap,
  HandHeart,
  HeartPulse,
  Home,
  Laptop,
  Siren,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/types";

/** Ikon yang bisa dipilih admin; namanya harus sama dengan Category::ICONS (backend). */
export const ICON_LABELS = {
  utensils: "Makanan",
  "heart-pulse": "Kesehatan",
  siren: "Darurat",
  "graduation-cap": "Pendidikan",
  home: "Tempat tinggal",
  "book-open": "Buku",
  laptop: "Laptop",
  bus: "Transportasi",
  ellipsis: "Umum",
};

export type CategoryIconName = keyof typeof ICON_LABELS;

const ICONS: Record<CategoryIconName, LucideIcon> = {
  utensils: Utensils,
  "heart-pulse": HeartPulse,
  siren: Siren,
  "graduation-cap": GraduationCap,
  home: Home,
  "book-open": BookOpen,
  laptop: Laptop,
  bus: Bus,
  ellipsis: HandHeart,
};

export function categoryIcon(category: Pick<Category, "icon"> | undefined): LucideIcon {
  return ICONS[category?.icon as CategoryIconName] ?? HandHeart;
}
