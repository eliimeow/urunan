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

/** Pengaturan pita donasi berjalan di landing page. */
export interface MarqueeSettings {
  is_active: boolean;
  sort: "latest" | "highest" | "random";
  period: "all" | "month" | "week" | "day";
  limit: number;
  speed: "slow" | "normal" | "fast";
}

export interface Faq {
  question: string;
  answer: string;
}

/** Satu bagian syarat dan ketentuan. */
export interface Term {
  title: string;
  body: string;
}

export interface Terms {
  terms: Term[];
  /** Null selama masih memakai teks bawaan. */
  updated_at: string | null;
}

/** Kontak yang kosong tidak ditampilkan. */
export interface Contact {
  email: string | null;
  /** Dengan kode negara, misalnya 6281234567890. */
  whatsapp: string | null;
  /** Nama pengguna tanpa "@". */
  instagram: string | null;
  address: string | null;
  hours: string | null;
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
  user?: { id: number; name: string; email: string; hide_name: boolean } | null;
  campaign?: { id: number; title: string; slug: string } | null;
}
