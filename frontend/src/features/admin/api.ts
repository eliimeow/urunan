import { api } from "@/lib/api-client";
import type {
  AdminStats,
  AuditLogItem,
  Campaign,
  Disbursement,
  Page,
  PageMeta,
  ReportItem,
  StudentProfile,
} from "@/types";

export type StudentReviewAction = "approve" | "reject";
export type CampaignReviewAction = "approve" | "reject" | "close" | "toggle_featured";
export type DisbursementResult = "processed" | "failed";
export type ReportResult = "investigating" | "resolved" | "dismissed";

export const getStats = () => api.get<AdminStats>("/api/admin/stats");

/** Ambil satu halaman daftar; `key` adalah nama properti data di respons backend. */
async function getPage<T>(path: string, key: string, page: number): Promise<Page<T>> {
  const res = await api.get<{ meta: PageMeta } & Record<string, unknown>>(
    `/api/admin/${path}?page=${page}`
  );
  return { items: res[key] as T[], meta: res.meta };
}

export const getStudents = (page: number) =>
  getPage<StudentProfile>("students", "student_profiles", page);

export const getCampaigns = (page: number) => getPage<Campaign>("campaigns", "campaigns", page);

export const getDisbursements = (page: number) =>
  getPage<Disbursement>("disbursements", "disbursements", page);

export const getReports = (page: number) => getPage<ReportItem>("reports", "reports", page);

export const getAuditLogs = (page: number) =>
  getPage<AuditLogItem>("audit-logs", "audit_logs", page);

export const reviewStudent = (
  id: number,
  input: { action: StudentReviewAction; rejection_reason: string | null }
) => api.post(`/api/admin/students/${id}/review`, input);

export const reviewCampaign = (
  id: number,
  input: { action: CampaignReviewAction; rejection_reason: string | null }
) => api.post(`/api/admin/campaigns/${id}/review`, input);

export const processDisbursement = (
  id: number,
  input: { status: DisbursementResult; note: string }
) => api.post(`/api/admin/disbursements/${id}/process`, input);

export const handleReport = (id: number, input: { status: ReportResult }) =>
  api.post(`/api/admin/reports/${id}/handle`, input);
