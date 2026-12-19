import { queue } from "@/features/admin/api";
import { api } from "@/lib/api-client";
import { toFormData } from "@/lib/form-data";
import type {
  AdminCategory,
  Announcement,
  Campaign,
  Contact,
  DonationMessage,
  Faq,
  HeroCta,
  HeroData,
  HeroIllustration,
  HeroSettings,
  MarqueeSettings,
  Term,
  Terms,
} from "@/types";

const CONFIG = "/api/admin/web-config";
const HERO = `${CONFIG}/hero`;

/** Kampanye yang masih menerima donasi dan bisa dipilih untuk slide. */
export type HeroCampaignOption = Pick<Campaign, "id" | "title" | "slug">;

export interface HeroConfig extends HeroData {
  campaigns: HeroCampaignOption[];
}

export interface HeroSlideInput {
  label: string;
  headline: string;
  headline_highlight: string;
  description: string;
  /** Gambar baru; null berarti gambar lama dipertahankan kecuali `remove_image`. */
  image: File | null;
  remove_image: boolean;
  illustration: HeroIllustration | "";
  /** String kosong berarti tanpa kampanye. */
  campaign_id: string;
  card_title: string;
  card_info: string;
  ctas: HeroCta[];
  is_active: boolean;
}

export const getHeroConfig = () => api.get<HeroConfig>(HERO);

export const updateHeroSettings = (settings: HeroSettings) => api.put(`${HERO}/settings`, settings);

/** `id` null untuk menambah slide baru. */
export function saveHeroSlide(id: number | null, { ctas, ...input }: HeroSlideInput) {
  const body = toFormData({
    ...input,
    remove_image: input.remove_image ? "1" : "0",
    is_active: input.is_active ? "1" : "0",
  });
  ctas.forEach((cta, i) => {
    for (const [key, value] of Object.entries(cta)) body.append(`ctas[${i}][${key}]`, value);
  });
  return api.post(id === null ? `${HERO}/slides` : `${HERO}/slides/${id}`, body);
}

export const setHeroSlideActive = (id: number, isActive: boolean) =>
  api.put(`${HERO}/slides/${id}/active`, { is_active: isActive });

export const reorderHeroSlides = (ids: number[]) => api.put(`${HERO}/slides/order`, { ids });

export const deleteHeroSlide = (id: number) => api.delete(`${HERO}/slides/${id}`);

export const getPublicAnnouncement = () =>
  api.get<{ announcement: Announcement | null }>("/api/announcement").then((res) => res.announcement);

export const getAnnouncement = () =>
  api.get<{ announcement: Announcement }>(`${CONFIG}/announcement`).then((res) => res.announcement);

export const updateAnnouncement = (input: Announcement) => api.put(`${CONFIG}/announcement`, input);

export const getMarquee = () => api.get<{ marquee: MarqueeSettings }>(`${CONFIG}/marquee`).then((res) => res.marquee);

export const updateMarquee = (input: MarqueeSettings) => api.put(`${CONFIG}/marquee`, input);

export const getFaqs = () => api.get<{ faqs: Faq[] }>(`${CONFIG}/faqs`).then((res) => res.faqs);

export const updateFaqs = (faqs: Faq[]) => api.put(`${CONFIG}/faqs`, { faqs });

export const getTerms = () => api.get<Terms>("/api/terms");

export const updateTerms = (terms: Term[]) => api.put<{ message: string }>(`${CONFIG}/terms`, { terms });

export const getContact = () => api.get<{ contact: Contact }>("/api/contact").then((res) => res.contact);

export const updateContact = (input: Contact) => api.put<{ message: string }>(`${CONFIG}/contact`, input);

export const getAdminCategories = () =>
  api.get<{ categories: AdminCategory[] }>(`${CONFIG}/categories`).then((res) => res.categories);

/** `id` null untuk menambah kategori baru. */
export const saveCategory = (id: number | null, input: { name: string; icon: string; is_active: boolean }) =>
  id === null ? api.post(`${CONFIG}/categories`, input) : api.put(`${CONFIG}/categories/${id}`, input);

export const deleteCategory = (id: number) => api.delete(`${CONFIG}/categories/${id}`);

export const messageQueue = queue<DonationMessage>("web-config/messages", "messages", "pesan-donasi");

export const setMessageHidden = (id: number, hidden: boolean) => api.put(`${CONFIG}/messages/${id}`, { hidden });
