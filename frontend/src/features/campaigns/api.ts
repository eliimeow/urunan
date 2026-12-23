import { api, openPrivateFile } from "@/lib/api-client";
import { filteredList } from "@/lib/filtered-list";
import { toFormData } from "@/lib/form-data";
import { fromPaginator } from "@/lib/pagination";
import type {
  Campaign,
  CampaignDocument,
  CampaignEngagement,
  CampaignStats,
  Category,
  Fundraiser,
  FundUsage,
  ManagedCampaign,
  Page,
  PageMeta,
  CampaignDonation,
  ReactionType,
  ReportItem,
} from "@/types";

interface CampaignDetail {
  campaign: Campaign;
  engagement: CampaignEngagement;
  is_saved: boolean;
}

interface FundraiserDetail {
  fundraiser: Fundraiser;
  campaigns: Campaign[];
}

export type DonationSort = "latest" | "largest";

interface CreateCampaignInput {
  category_id: string;
  title: string;
  short_description: string;
  story: string;
  target_amount: string;
  deadline_at: string;
  cover_image: File | null;
  documents: File[];
}

interface UploadDocumentInput {
  type: CampaignDocument["type"];
  title: string;
  file: File;
}

export const getCategories = () =>
  api.get<{ categories: Category[] }>("/api/categories").then((res) => res.categories || []);

export function getCampaigns(filters: {
  category: string;
  search: string;
  page: number;
}): Promise<Page<Campaign>> {
  const params = new URLSearchParams({ page: String(filters.page) });
  if (filters.category) params.set("category", filters.category);
  if (filters.search.trim()) params.set("search", filters.search.trim());

  return api.get<{ data: Campaign[] } & PageMeta>(`/api/campaigns?${params}`).then(fromPaginator);
}

export const getCampaign = (slug: string) => api.get<CampaignDetail>(`/api/campaigns/${slug}`);

export const getCampaignDonations = (
  campaignId: number,
  sort: DonationSort,
  page: number
): Promise<Page<CampaignDonation>> =>
  api
    .get<{ data: CampaignDonation[] } & PageMeta>(
      `/api/campaigns/${campaignId}/donations?sort=${sort}&page=${page}`
    )
    .then(fromPaginator);

export const getFundraiser = (id: string) => api.get<FundraiserDetail>(`/api/fundraisers/${id}`);

export const recordCampaignView = (campaignId: number) =>
  api
    .post<{ views_count: number }>(`/api/campaigns/${campaignId}/view`)
    .then((res) => res.views_count);

/** `null` membatalkan reaksi. */
export const reactToCampaign = (campaignId: number, type: ReactionType | null) =>
  api.post<CampaignEngagement>(`/api/campaigns/${campaignId}/reaction`, { type });

export const saveCampaign = (campaignId: number, saved: boolean) =>
  api.put<{ message: string; is_saved: boolean }>(`/api/campaigns/${campaignId}/save`, { saved });

export const getSavedCampaigns = (page: number): Promise<Page<Campaign>> =>
  api.get<{ data: Campaign[] } & PageMeta>(`/api/my/saved-campaigns?page=${page}`).then(fromPaginator);

interface MyCampaignsData {
  campaigns: Campaign[];
  /** Kampanye yang sedang memakai jatah, termasuk yang disuspend. */
  active_count: number;
  active_limit: number;
}

export const getMyCampaigns = () => api.get<MyCampaignsData>("/api/my/campaigns");

/** Kampanye milik sendiri yang sudah tidak berjalan; statusnya memakai HistoryStatus. */
export const myCampaignHistory = filteredList<Campaign, { data: Campaign[] } & PageMeta>(
  "/api/my/campaigns/history",
  "riwayat-kampanye",
  fromPaginator
);

export const getManagedCampaign = (id: number) =>
  api.get<{ campaign: ManagedCampaign }>(`/api/my/campaigns/${id}`).then((res) => res.campaign);

/** Rentang grafik dalam hari; 91 hari dikelompokkan per minggu oleh backend. */
export type StatsRange = 7 | 30 | 91;

export const getCampaignStats = (id: number, days: StatsRange) =>
  api.get<CampaignStats>(`/api/my/campaigns/${id}/stats?days=${days}`);

export const submitCampaignAppeal = (campaignId: number, message: string, attachments: File[]) =>
  api.post(`/api/campaigns/${campaignId}/appeal`, toFormData({ message, attachments }));

export const withdrawCampaignAppeal = (campaignId: number) => api.delete(`/api/campaigns/${campaignId}/appeal`);

export const createCampaign = (input: CreateCampaignInput) =>
  api.post("/api/campaigns", toFormData({ ...input, submit_for_review: "1" }));

/** Ajukan ulang kampanye yang ditolak. */
export const resubmitCampaign = (campaignId: number) => api.post(`/api/campaigns/${campaignId}/submit-review`);

export const uploadDocument = (campaignId: number, input: UploadDocumentInput) =>
  api.post(`/api/campaigns/${campaignId}/documents`, toFormData({ ...input }));

export const deleteCampaignDocument = (campaignId: number, documentId: number) =>
  api.delete(`/api/campaigns/${campaignId}/documents/${documentId}`);

export const openCampaignDocument = (id: number) => openPrivateFile(`/api/campaign-documents/${id}/download`);

export function uploadCampaignImages(campaignId: number, files: File[]) {
  const formData = new FormData();
  files.forEach((file) => formData.append("images[]", file));
  return api.post(`/api/campaigns/${campaignId}/images`, formData);
}

export const deleteCampaignImage = (campaignId: number, imageId: number) =>
  api.delete(`/api/campaigns/${campaignId}/images/${imageId}`);

export const addCampaignUpdate = (
  campaignId: number,
  input: { title: string; content: string; image: File | null }
) => api.post(`/api/campaigns/${campaignId}/updates`, toFormData(input));

export const editCampaignUpdate = (campaignId: number, updateId: number, input: { title: string; content: string }) =>
  api.put(`/api/campaigns/${campaignId}/updates/${updateId}`, input);

export const deleteCampaignUpdate = (campaignId: number, updateId: number) =>
  api.delete(`/api/campaigns/${campaignId}/updates/${updateId}`);

export const getFundUsage = (campaignId: number) => api.get<FundUsage>(`/api/campaigns/${campaignId}/funds`);

export const addCampaignExpense = (
  campaignId: number,
  input: { title: string; amount: string; spent_on: string; receipt: File | null }
) => api.post(`/api/campaigns/${campaignId}/expenses`, toFormData(input));

export const deleteCampaignExpense = (campaignId: number, expenseId: number) =>
  api.delete(`/api/campaigns/${campaignId}/expenses/${expenseId}`);

export const requestDisbursement = (
  campaignId: number,
  input: { amount: number; note: string | null }
) => api.post(`/api/campaigns/${campaignId}/disbursements`, input);

export const reportCampaign = (
  campaignId: number,
  input: { reason: ReportItem["reason"]; detail: string }
) => api.post(`/api/campaigns/${campaignId}/report`, input);
