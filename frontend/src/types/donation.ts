import type { PaymentMethod } from "@/lib/payment-methods";
import type { Campaign } from "./campaign";
import type { Tier } from "./tier";

/** Cara membayar satu donasi: nomor atau kode bayar, atau gambar QR. */
export interface PaymentInstruction {
  method: PaymentMethod["id"];
  code: string | null;
  /** Kode perusahaan; hanya untuk Mandiri. */
  biller_code: string | null;
  qr_url: string | null;
}

export interface Donation {
  id: number;
  order_id: string;
  campaign_id: number;
  user_id: number;
  is_anonymous: boolean;
  message: string | null;
  /** Nominal donasi; berkurang bila sebagian dikembalikan, dan kembali utuh bila dikembalikan seluruhnya. */
  amount: number;
  /** Total yang sudah dikembalikan ke donatur. */
  refunded_amount: number;
  status: "pending" | "paid" | "failed" | "expired" | "cancelled" | "refunded";
  /** Halaman pembayaran di Midtrans, untuk metode yang tidak punya kode bayar. */
  snap_redirect_url: string | null;
  payment_type: string | null;
  payment_instruction: PaymentInstruction | null;
  paid_at: string | null;
  expired_at: string | null;
  created_at: string;
  campaign?: Pick<Campaign, "id" | "title" | "slug" | "cover_image" | "status" | "deadline_at">;
}

/** Isi Thank You Card; hanya ada untuk donasi lunas milik pengguna. */
export interface ThankYouCard {
  id: number;
  order_id: string;
  donor_name: string;
  /** Donasinya anonim, atau nama disembunyikan di pengaturan. */
  is_name_hidden: boolean;
  amount: number;
  paid_at: string;
  /** Null bila disembunyikan di pengaturan. */
  tier: Tier | null;
  campaign: {
    title: string;
    /** Null bila halaman kampanyenya tidak bisa dibuka publik. */
    slug: string | null;
    category_icon: string | null;
  };
}

/** Ringkasan donasi lunas milik pengguna. */
export interface DonationImpact {
  total_donated: number;
  /** Kampanye unik; berdonasi berkali-kali ke kampanye yang sama dihitung satu. */
  campaigns_count: number;
  donations_count: number;
}

export interface PublicDonation {
  id: number;
  donor_name: string;
  /** Null bila tidak ada foto atau nama donatur disembunyikan. */
  avatar: string | null;
  is_anonymous: boolean;
  amount: number;
  message: string | null;
  paid_at: string;
}

/** Donasi di daftar donatur kampanye. */
export interface CampaignDonation extends PublicDonation {
  /** Null bila nama atau tier donatur disembunyikan. */
  tier: Tier | null;
}

export interface LeaderboardEntry {
  rank_no: number;
  /** Null bila donatur menyembunyikan namanya. */
  user_id: number | null;
  donor_name: string;
  /** Null bila tidak ada foto atau nama donatur disembunyikan. */
  avatar: string | null;
  /** Null bila nama atau tier donatur disembunyikan. */
  tier: Tier | null;
  total_donated: number;
  donations_count: number;
  last_donated_at: string;
}
