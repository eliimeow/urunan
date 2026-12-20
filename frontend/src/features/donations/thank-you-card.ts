import { Blob as BlobShape, Bolt, Flower, Sparkle, Spiral } from "@/components/common/Decor";
import type { CardArtName } from "@/components/common/illustrations";
import type { CategoryIconName } from "@/features/campaigns/category-icon";
import { nodeToPng } from "@/lib/node-to-png";
import type { ThankYouCard } from "@/types";

type Shape = typeof Flower;

interface CardDesign {
  art: CardArtName;
  /** Warna latar gambar dan bingkai PNG. */
  tone: string;
  /** Bentuk putih di belakang gambar utama. */
  backdrop: Shape;
  /** Ornamen kiri dan kanan. */
  ornaments: [{ shape: Shape; className: string }, { shape: Shape; className: string }];
}

const DESIGNS: Record<CardArtName, CardDesign> = {
  learning: {
    art: "learning",
    tone: "bg-info",
    backdrop: BlobShape,
    ornaments: [
      { shape: Sparkle, className: "text-warning" },
      { shape: Spiral, className: "text-highlight" },
    ],
  },
  health: {
    art: "health",
    tone: "bg-highlight",
    backdrop: Flower,
    ornaments: [
      { shape: Flower, className: "text-warning" },
      { shape: Sparkle, className: "text-main" },
    ],
  },
  shelter: {
    art: "shelter",
    tone: "bg-danger",
    backdrop: BlobShape,
    ornaments: [
      { shape: Bolt, className: "text-warning" },
      { shape: Sparkle, className: "text-secondary-background" },
    ],
  },
  food: {
    art: "food",
    tone: "bg-warning",
    backdrop: Flower,
    ornaments: [
      { shape: Sparkle, className: "text-danger" },
      { shape: Spiral, className: "text-main" },
    ],
  },
  home: {
    art: "home",
    tone: "bg-accent",
    backdrop: BlobShape,
    ornaments: [
      { shape: Spiral, className: "text-warning" },
      { shape: Flower, className: "text-highlight" },
    ],
  },
  care: {
    art: "care",
    tone: "bg-main",
    backdrop: Flower,
    ornaments: [
      { shape: Flower, className: "text-highlight" },
      { shape: Sparkle, className: "text-warning" },
    ],
  },
};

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

/** Desain mengikuti ikon kategori, jadi kategori baru dari admin langsung punya kartu yang cocok. */
export const cardDesign = (card: ThankYouCard): CardDesign =>
  DESIGNS[ART_BY_ICON[card.campaign.category_icon as CategoryIconName] ?? "care"];

const MESSAGES = [
  "Setiap kebaikan memiliki arti. Terima kasih telah menjadi bagian dari perubahan dan membawa harapan bagi mereka yang membutuhkan.",
  "Di balik donasi ini ada seseorang yang harinya terasa lebih ringan. Terima kasih sudah memilih untuk peduli.",
  "Kebaikan Anda mungkin terasa kecil, tetapi bagi yang menerimanya, artinya besar sekali. Terima kasih!",
  "Harapan tumbuh karena ada orang seperti Anda. Terima kasih sudah ikut menjaganya tetap menyala.",
  "Anda tidak hanya memberi donasi, tetapi juga semangat untuk terus melangkah. Terima kasih dari hati kami.",
];

/** Tetap untuk donasi yang sama, jadi kartunya tidak berubah saat dibuka lagi. */
export const cardMessage = (card: ThankYouCard) => MESSAGES[card.id % MESSAGES.length];

/** Ukuran rancangan kartu dalam piksel; di halaman, kartunya diperbesar atau diperkecil dari ukuran ini. */
export const CARD_WIDTH = 360;
export const CARD_HEIGHT = 590;

const FRAME_MARGIN = 36;

/** PNG sekitar 1300 x 1990 piksel, dengan latar sewarna kartunya. */
export async function cardToFile(node: HTMLElement, card: ThankYouCard): Promise<File> {
  const blob = await nodeToPng(node, {
    width: CARD_WIDTH + FRAME_MARGIN * 2,
    height: CARD_HEIGHT + FRAME_MARGIN * 2,
    scale: 3,
    // Warna dan garis kotak ditulis langsung, karena cn() menganggap keduanya sama-sama latar
    frameClassName: `${cardDesign(card).tone} bg-grid`,
  });
  return new File([blob], `thank-you-card-${card.order_id}.png`, { type: "image/png" });
}
