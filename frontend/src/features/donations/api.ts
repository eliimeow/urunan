import { api } from "@/lib/api-client";
import { filteredList } from "@/lib/filtered-list";
import { fromPaginator } from "@/lib/pagination";
import type { PaymentMethod } from "@/lib/payment-methods";
import type { Donation, DonationImpact, LeaderboardEntry, MyTier, PageMeta, ThankYouCard, Tier, TierChange } from "@/types";

export type LeaderboardPeriod = "all" | "month";

export interface DonateInput {
  amount: number;
  payment_method: PaymentMethod["id"];
  is_anonymous: boolean;
  message: string | null;
}

export interface DonateResponse {
  donation: Donation;
  snap_token: string;
  snap_redirect_url: string | null;
  client_key: string;
  snap_js_url: string;
}

export const donate = (campaignId: number, input: DonateInput) =>
  api.post<DonateResponse>(`/api/campaigns/${campaignId}/donate`, input);

export const myDonations = filteredList<Donation, { data: Donation[] } & PageMeta>(
  "/api/my/donations",
  "riwayat-donasi",
  fromPaginator
);

/** Donasi yang harus diselesaikan atau dibatalkan dulu; null bila boleh berdonasi. */
export const getPendingDonation = () =>
  api.get<{ donation: Donation | null }>("/api/my/donations/pending").then((res) => res.donation);

export const cancelDonation = (orderId: string) => api.post(`/api/donations/${orderId}/cancel`);

export const getThankYouCard = (orderId: string) =>
  api.get<{ card: ThankYouCard }>(`/api/donations/${orderId}/thank-you-card`).then((res) => res.card);

export const myThankYouCards = (page: number) =>
  api.get<{ data: ThankYouCard[] } & PageMeta>(`/api/my/thank-you-cards?page=${page}`).then(fromPaginator);

export const getMyImpact = () =>
  api.get<{ impact: DonationImpact }>("/api/my/donations/impact").then((res) => res.impact);

export const getMyTier = () => api.get<MyTier>("/api/my/tier");

export const getTierOptions = () =>
  api.get<{ tiers: Tier[] }>("/api/tiers").then((res) => res.tiers.map(({ key, name }) => ({ value: key, label: name })));

/** `tier_change` terisi bila donasi ini menaikkan tier donaturnya. */
export type DonationDetail = Donation & { tier_change: TierChange | null };

/** `refresh` meminta backend menanyakan status terbaru ke Midtrans. */
export const getDonation = (orderId: string, refresh = false) =>
  api
    .get<{ donation: Donation; tier_change: TierChange | null }>(`/api/donations/${orderId}${refresh ? "?refresh=1" : ""}`)
    .then(({ donation, tier_change }): DonationDetail => ({ ...donation, tier_change }));

export const getLeaderboard = (period: LeaderboardPeriod) =>
  api
    .get<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard?period=${period}`)
    .then((res) => res.leaderboard || []);
