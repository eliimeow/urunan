import { api } from "@/lib/api-client";
import { filteredList } from "@/lib/filtered-list";
import { fromPaginator } from "@/lib/pagination";
import type { Donation, DonationImpact, LeaderboardEntry, PageMeta } from "@/types";

export type LeaderboardPeriod = "all" | "month";

export interface DonateInput {
  amount: number;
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

export const getMyImpact = () =>
  api.get<{ impact: DonationImpact }>("/api/my/donations/impact").then((res) => res.impact);

/** `refresh` meminta backend menanyakan status terbaru ke Midtrans. */
export const getDonation = (orderId: string, refresh = false) =>
  api
    .get<{ donation: Donation }>(`/api/donations/${orderId}${refresh ? "?refresh=1" : ""}`)
    .then((res) => res.donation);

export const getLeaderboard = (period: LeaderboardPeriod) =>
  api
    .get<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard?period=${period}`)
    .then((res) => res.leaderboard || []);
