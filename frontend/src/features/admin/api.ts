import { format } from "date-fns";
import { api, downloadPrivateFile, openPrivateFile } from "@/lib/api-client";
import type {
  AdminAppeal,
  AdminCampaignDetail,
  AdminStats,
  AdminUser,
  AuditLogFilterOptions,
  AuditLogItem,
  Campaign,
  Disbursement,
  Page,
  PageMeta,
  ReportItem,
  StudentProfile,
  SuspensionTag,
  User,
  UserInput,
} from "@/types";

export type StudentReviewAction = "approve" | "reject";
export type CampaignReviewAction = "approve" | "reject" | "close" | "toggle_featured";
export type DisbursementResult = "processed" | "failed";
export type ReportResult = "investigating" | "resolved" | "dismissed";

export const getStats = () => api.get<AdminStats>("/api/admin/stats");

/** Ambil satu halaman daftar; `key` adalah nama properti data di respons backend. */
async function getPage<T>(path: string, key: string, page: number, status?: string): Promise<Page<T>> {
  const params = new URLSearchParams({ page: String(page) });
  // Beberapa status dipisah koma, misalnya "approved,rejected"
  if (status) params.set("status", status);

  const res = await api.get<{ meta: PageMeta } & Record<string, unknown>>(`/api/admin/${path}?${params}`);
  return { items: res[key] as T[], meta: res.meta };
}

export const getStudents = (status: string, page: number) =>
  getPage<StudentProfile>("students", "student_profiles", page, status);

export const getCampaigns = (status: string, page: number) => getPage<Campaign>("campaigns", "campaigns", page, status);

export const getDisbursements = (status: string, page: number) =>
  getPage<Disbursement>("disbursements", "disbursements", page, status);

export const getReports = (status: string, page: number) => getPage<ReportItem>("reports", "reports", page, status);

/** Filter yang kosong berarti tidak dipakai. */
export interface AuditLogFilters {
  q: string;
  action: string;
  type: string;
  user_id: string;
}

const auditLogParams = (filters: AuditLogFilters) =>
  new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));

export async function getAuditLogs(filters: AuditLogFilters, page: number): Promise<Page<AuditLogItem>> {
  const params = auditLogParams(filters);
  params.set("page", String(page));

  const res = await api.get<{ audit_logs: AuditLogItem[]; meta: PageMeta }>(`/api/admin/audit-logs?${params}`);
  return { items: res.audit_logs, meta: res.meta };
}

export const getAuditLogFilters = () => api.get<AuditLogFilterOptions>("/api/admin/audit-logs/filters");

/** Unduh semua log yang cocok dengan filter, bukan hanya halaman yang sedang tampil. */
export const exportAuditLogs = (filters: AuditLogFilters) =>
  downloadPrivateFile(`/api/admin/audit-logs/export?${auditLogParams(filters)}`, `audit-log-${format(new Date(), "yyyy-MM-dd")}.csv`);

export const reviewStudent = (
  id: number,
  input: { action: StudentReviewAction; rejection_reason: string | null }
) => api.post(`/api/admin/students/${id}/review`, input);

export const reviewCampaign = (
  id: number,
  input: { action: CampaignReviewAction; rejection_reason: string | null }
) => api.post(`/api/admin/campaigns/${id}/review`, input);

export const getCampaignDetail = (id: number) =>
  api.get<{ campaign: AdminCampaignDetail }>(`/api/admin/campaigns/${id}`).then((res) => res.campaign);

export const openCampaignDocument = (id: number) => openPrivateFile(`/api/campaign-documents/${id}/download`);

export const suspendCampaign = (id: number, input: { tag: SuspensionTag; reason: string }) =>
  api.post(`/api/admin/campaigns/${id}/suspend`, input);

export const unsuspendCampaign = (id: number) => api.post(`/api/admin/campaigns/${id}/unsuspend`);

export const processDisbursement = (
  id: number,
  input: { status: DisbursementResult; note: string }
) => api.post(`/api/admin/disbursements/${id}/process`, input);

export const handleReport = (id: number, input: { status: ReportResult }) =>
  api.post(`/api/admin/reports/${id}/handle`, input);

export interface UserFilters {
  q: string;
  role: User["role"] | "";
  status: "active" | "inactive" | "";
}

export async function getUsers(filters: UserFilters, page: number): Promise<Page<AdminUser>> {
  const params = new URLSearchParams({ page: String(page) });
  if (filters.q) params.set("q", filters.q);
  if (filters.role) params.set("role", filters.role);
  if (filters.status) params.set("status", filters.status);

  const res = await api.get<{ users: AdminUser[]; meta: PageMeta }>(`/api/admin/users?${params}`);
  return { items: res.users, meta: res.meta };
}

export const createUser = (input: UserInput) =>
  api.post<{ message: string }>("/api/admin/users", input);

export const updateUser = (id: number, input: Partial<UserInput>) =>
  api.put<{ message: string }>(`/api/admin/users/${id}`, input);

export const suspendUser = (id: number, input: { tag: SuspensionTag; reason: string; is_permanent: boolean }) =>
  api.post(`/api/admin/users/${id}/suspend`, input);

export const unsuspendUser = (id: number) => api.post(`/api/admin/users/${id}/unsuspend`);

export const deleteUser = (id: number) => api.delete(`/api/admin/users/${id}`);

export type AppealAction = "approve" | "reject" | "permanent";

export const getAppeals = (status: string, page: number) => getPage<AdminAppeal>("appeals", "appeals", page, status);

export const reviewAppeal = (id: number, input: { action: AppealAction; response: string | null }) =>
  api.post(`/api/admin/appeals/${id}/review`, input);

export const getCampaignAppeals = (status: string, page: number) =>
  getPage<AdminAppeal>("campaign-appeals", "appeals", page, status);

export const reviewCampaignAppeal = (id: number, input: { action: AppealAction; response: string | null }) =>
  api.post(`/api/admin/campaign-appeals/${id}/review`, input);
