import { api } from "@/lib/api-client";
import type {
  AdminAppeal,
  AdminStats,
  AdminUser,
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

export const getAppeals = (page: number) => getPage<AdminAppeal>("appeals", "appeals", page);

export const reviewAppeal = (id: number, input: { action: AppealAction; response: string | null }) =>
  api.post(`/api/admin/appeals/${id}/review`, input);
