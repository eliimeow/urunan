import type { Campaign } from "./campaign";
import type { PublicDonation } from "./donation";
import type { Faq, LinkTarget, MarqueeSettings } from "./web-config";

export interface RecentDonation extends PublicDonation {
  campaign: Pick<Campaign, "title" | "slug">;
}

export interface HeroCta {
  /** Di bawah deskripsi (kiri) atau di dalam kartu (kanan). */
  placement: "content" | "card";
  label: string;
  target: LinkTarget;
  href: string;
}

export type HeroIllustration = "friends" | "jar" | "review";

export interface HeroSlide {
  id: number;
  label: string;
  headline: string;
  /** Akhir judul yang digarisbawahi. */
  headline_highlight: string | null;
  description: string;
  image: string | null;
  illustration: HeroIllustration | null;
  campaign_id: number | null;
  card_title: string | null;
  card_info: string | null;
  ctas: HeroCta[];
  is_active: boolean;
  /** Data kampanye terkini; null bila slide tidak terhubung ke kampanye atau kampanyenya sudah dihapus. */
  campaign: Campaign | null;
}

export interface HeroSettings {
  autoplay: boolean;
  interval_seconds: number;
  max_slides: number;
}

export interface HeroData {
  settings: HeroSettings;
  slides: HeroSlide[];
}

/** Ringkasan beranda publik. */
export interface HomeData {
  stats: {
    total_raised: number;
    donors_count: number;
    donations_count: number;
    active_campaigns: number;
  };
  hero: HeroData;
  faqs: Faq[];
  /** Null bila dinonaktifkan admin. */
  marquee: { speed: MarqueeSettings["speed"]; donations: RecentDonation[] } | null;
  recent_donations: RecentDonation[];
}
