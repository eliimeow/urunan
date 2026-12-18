import { format } from "date-fns";
import { api, downloadPrivateFile } from "@/lib/api-client";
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
export type CampaignReviewAction = "approve" | "reject" | "complete" | "toggle_featured";
export type DisbursementResult = "processed" | "failed";
export type ReportResult = "investigating" | "resolved" | "dismissed";

export const getStats = () => api.get<AdminStats>("/api/admin/stats");

/** Buang filter yang kosong. */
const toParams = (filters: object) =>
  new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "") as [string, string][]);

/** Unduh semua data yang cocok dengan filter, bukan hanya halaman yang sedang tampil. */
const exportCsv = (path: string, filters: object, name: string) =>
  downloadPrivateFile(`/api/admin/${path}/export?${toParams(filters)}`, `${name}-${format(new Date(), "yyyy-MM-dd")}.csv`);

/** Filter daftar antrean admin. String kosong berarti tidak dipakai. */
export interface QueueFilters {
  q: string;
  /** Boleh beberapa status dipisah koma, misalnya "approved,rejected". */
  status: string;
  /** Filter khusus tiap daftar, dengan nama query di backend sebagai kunci, misalnya `university` atau `tag`. */
  [param: string]: string;
}

/**
 * Daftar dan export satu antrean admin. `key` adalah nama properti data di respons backend,
 * dan `name` awal nama file CSV.
 */
function queue<T>(path: string, key: string, name: string) {
  return {
    list: async (filters: QueueFilters, page: number): Promise<Page<T>> => {
      const params = toParams({ ...filters, page: String(page) });
      const res = await api.get<{ meta: PageMeta } & Record<string, unknown>>(`/api/admin/${path}?${params}`);
      return { items: res[key] as T[], meta: res.meta };
    },
    exportCsv: (filters: QueueFilters) => exportCsv(path, filters, name),
  };
}

export const studentQueue = queue<StudentProfile>("students", "student_profiles", "verifikasi-mahasiswa");
export const campaignQueue = queue<Campaign>("campaigns", "campaigns", "kampanye");
export const disbursementQueue = queue<Disbursement>("disbursements", "disbursements", "pencairan-dana");
export const reportQueue = queue<ReportItem>("reports", "reports", "laporan");
export const accountAppealQueue = queue<AdminAppeal>("appeals", "appeals", "banding-akun");
export const campaignAppealQueue = queue<AdminAppeal>("campaign-appeals", "appeals", "banding-kampanye");

const getOptions = (path: string) =>
  api.get<{ options: string[] }>(`/api/admin/${path}/filters`).then((res) => res.options.map((value) => ({ value, label: value })));

/** Status yang benar-benar dipakai kampanye saat ini. */
export const getCampaignStatuses = () =>
  api.get<{ statuses: string[] }>("/api/admin/campaigns/filters").then((res) => res.statuses);

export const getUniversityOptions = () => getOptions("students");
export const getBankOptions = () => getOptions("disbursements");

/** Filter yang kosong berarti tidak dipakai. */
export interface AuditLogFilters {
  q: string;
  action: string;
  type: string;
  user_id: string;
}

export async function getAuditLogs(filters: AuditLogFilters, page: number): Promise<Page<AuditLogItem>> {
  const params = toParams(filters);
  params.set("page", String(page));

  const res = await api.get<{ audit_logs: AuditLogItem[]; meta: PageMeta }>(`/api/admin/audit-logs?${params}`);
  return { items: res.audit_logs, meta: res.meta };
}

export const getAuditLogFilters = () => api.get<AuditLogFilterOptions>("/api/admin/audit-logs/filters");

export const exportAuditLogs = (filters: AuditLogFilters) => exportCsv("audit-logs", filters, "audit-log");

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
  const params = toParams({ ...filters, page: String(page) });

  const res = await api.get<{ users: AdminUser[]; meta: PageMeta }>(`/api/admin/users?${params}`);
  return { items: res.users, meta: res.meta };
}

export const exportUsers = (filters: UserFilters) => exportCsv("users", filters, "pengguna");

export const createUser = (input: UserInput) =>
  api.post<{ message: string }>("/api/admin/users", input);

export const updateUser = (id: number, input: Partial<UserInput>) =>
  api.put<{ message: string }>(`/api/admin/users/${id}`, input);

export const suspendUser = (id: number, input: { tag: SuspensionTag; reason: string; is_permanent: boolean }) =>
  api.post(`/api/admin/users/${id}/suspend`, input);

export const unsuspendUser = (id: number) => api.post(`/api/admin/users/${id}/unsuspend`);

export const deleteUser = (id: number) => api.delete(`/api/admin/users/${id}`);

export type AppealAction = "approve" | "reject" | "permanent";

export const reviewAppeal = (id: number, input: { action: AppealAction; response: string | null }) =>
  api.post(`/api/admin/appeals/${id}/review`, input);

export const reviewCampaignAppeal = (id: number, input: { action: AppealAction; response: string | null }) =>
  api.post(`/api/admin/campaign-appeals/${id}/review`, input);
