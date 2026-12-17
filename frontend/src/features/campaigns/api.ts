import { api } from "@/lib/api-client";
import { toFormData } from "@/lib/form-data";
import { fromPaginator } from "@/lib/pagination";
import type {
  Campaign,
  CampaignDocument,
  Category,
  Page,
  PageMeta,
  PublicDonation,
  ReportItem,
} from "@/types";

export interface CampaignDetail {
  campaign: Campaign;
  recent_donations: PublicDonation[];
}

export interface CreateCampaignInput {
  category_id: string;
  title: string;
  short_description: string;
  story: string;
  target_amount: string;
  deadline_at: string;
  cover_image: File | null;
}

export interface UploadDocumentInput {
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

export const getMyCampaigns = () =>
  api.get<{ campaigns: Campaign[] }>("/api/my/campaigns").then((res) => res.campaigns || []);

export const createCampaign = (input: CreateCampaignInput) =>
  api.post("/api/campaigns", toFormData({ ...input, submit_for_review: "1" }));

export const uploadDocument = (campaignId: number, input: UploadDocumentInput) =>
  api.post(`/api/campaigns/${campaignId}/documents`, toFormData({ ...input }));

export const addCampaignUpdate = (campaignId: number, input: { title: string; content: string }) =>
  api.post(`/api/campaigns/${campaignId}/updates`, input);

export const requestDisbursement = (
  campaignId: number,
  input: { amount: number; note: string | null }
) => api.post(`/api/campaigns/${campaignId}/disbursements`, input);

export const reportCampaign = (
  campaignId: number,
  input: { reason: ReportItem["reason"]; detail: string }
) => api.post(`/api/campaigns/${campaignId}/report`, input);
