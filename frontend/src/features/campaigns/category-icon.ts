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
import type { CardArtName } from "@/components/common/illustrations";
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

const ART_BY_ICON: Record<CategoryIconName, CardArtName> = {
  "graduation-cap": "learning",
  "book-open": "learning",
  laptop: "learning",
  "heart-pulse": "health",
  siren: "shelter",
  utensils: "food",
  home: "home",
  bus: "care",
  ellipsis: "care",
};

/** Gambar yang mewakili kategori, untuk halaman kampanye dan Thank You Card. */
export const categoryArt = (icon: string | null | undefined): CardArtName => ART_BY_ICON[icon as CategoryIconName] ?? "care";
