import type { Category } from "./campaign";

/** Halaman di situs ini, atau URL luar yang dibuka di tab baru. */
export type LinkTarget = "internal" | "external";

export interface Announcement {
  is_active: boolean;
  tone: "info" | "success" | "warning" | "error";
  message: string | null;
  /** Null bila pengumuman tanpa tautan; selalu terisi bersama `href`. */
  link_label: string | null;
  target: LinkTarget;
  href: string | null;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface AdminCategory extends Category {
  campaigns_count: number;
}

/** Pesan donasi yang dimoderasi admin. */
export interface DonationMessage {
  id: number;
  is_anonymous: boolean;
  message: string;
  /** Terisi bila pesannya disembunyikan dari publik. */
  message_hidden_at: string | null;
  amount: number;
  paid_at: string;
  user?: { id: number; name: string; email: string } | null;
  campaign?: { id: number; title: string; slug: string } | null;
}
