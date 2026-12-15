"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch, formatDate, formatRupiah } from "@/lib/api";
import type {
  AuditLogItem,
  Campaign,
  Disbursement,
  ReportItem,
  StudentProfile,
} from "@/types/urunan";

interface AdminStats {
  pending_students: number;
  pending_campaigns: number;
  active_campaigns: number;
  pending_disbursements: number;
  open_reports: number;
  total_donations_paid: number;
}

export default function AdminPage() {
  const router = useRouter();
  const { user, token, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<"students" | "campaigns" | "disbursements" | "reports" | "audit">("students");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [disbursements, setDisbursements] = useState<Disbursement[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      const [st, stu, cmp, disb, rep, aud] = await Promise.all([
        apiFetch<AdminStats>("/api/admin/stats", { token }),
        apiFetch<{ student_profiles: StudentProfile[] }>("/api/admin/students", { token }),
        apiFetch<{ campaigns: Campaign[] }>("/api/admin/campaigns", { token }),
        apiFetch<{ disbursements: Disbursement[] }>("/api/admin/disbursements", { token }),
        apiFetch<{ reports: ReportItem[] }>("/api/admin/reports", { token }),
        apiFetch<{ audit_logs: AuditLogItem[] }>("/api/admin/audit-logs", { token }),
      ]);
      setStats(st);
      setStudents(stu.student_profiles || []);
      setCampaigns(cmp.campaigns || []);
      setDisbursements(disb.disbursements || []);
      setReports(rep.reports || []);
      setAuditLogs(aud.audit_logs || []);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) {
      router.replace("/");
      return;
    }
    if (!authLoading && user?.role === "admin") {
      loadAll();
    }
  }, [authLoading, user, router, loadAll]);

  async function reviewStudent(id: number, action: "approve" | "reject") {
    if (!token) return;
    const rejectionReason = action === "reject" ? prompt("Alasan penolakan:") || "Dokumen tidak sesuai" : null;
    await apiFetch(`/api/admin/students/${id}/review`, {
      method: "POST",
      token,
      body: JSON.stringify({ action, rejection_reason: rejectionReason }),
    });
    setFeedback(`Verifikasi mahasiswa #${id} diperbarui.`);
    await loadAll();
  }

  async function reviewCampaign(id: number, action: "approve" | "reject" | "close" | "toggle_featured") {
    if (!token) return;
    const rejectionReason = action === "reject" ? prompt("Alasan penolakan:") || "Perlu perbaikan data" : null;
    await apiFetch(`/api/admin/campaigns/${id}/review`, {
      method: "POST",
      token,
      body: JSON.stringify({ action, rejection_reason: rejectionReason }),
    });
    setFeedback(`Kampanye #${id} diperbarui.`);
    await loadAll();
  }

  async function processDisbursement(id: number, status: "processed" | "failed") {
    if (!token) return;
    const note = prompt("Catatan transfer / keterangan:") || "";
    await apiFetch(`/api/admin/disbursements/${id}/process`, {
      method: "POST",
      token,
      body: JSON.stringify({ status, note }),
    });
    setFeedback(`Pencairan #${id} ditandai ${status}.`);
    await loadAll();
  }

  async function handleReport(id: number, status: "investigating" | "resolved" | "dismissed") {
    if (!token) return;
    await apiFetch(`/api/admin/reports/${id}/handle`, {
      method: "POST",
      token,
      body: JSON.stringify({ status }),
    });
    setFeedback(`Laporan #${id} diperbarui.`);
    await loadAll();
  }

  if (authLoading || !user) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Memuat panel admin...</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Admin Panel Urunan</h1>
      <p className="mt-1 text-xs text-slate-500">
        Verifikasi mahasiswa, moderasi kampanye, pencairan dana, dan audit log.
      </p>

      {stats && (
        <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-500">KYC Pending</p>
            <p className="mt-1 text-xl font-extrabold text-amber-600">{stats.pending_students}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-500">Kampanye Review</p>
            <p className="mt-1 text-xl font-extrabold text-amber-600">{stats.pending_campaigns}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-500">Kampanye Aktif</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-700">{stats.active_campaigns}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-500">Pencairan Pending</p>
            <p className="mt-1 text-xl font-extrabold text-blue-600">{stats.pending_disbursements}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-500">Laporan Terbuka</p>
            <p className="mt-1 text-xl font-extrabold text-rose-600">{stats.open_reports}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-500">Total Donasi Paid</p>
            <p className="mt-1 text-base font-extrabold text-emerald-700">
              {formatRupiah(stats.total_donations_paid)}
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ["students", "Verifikasi Mahasiswa"],
            ["campaigns", "Moderasi Kampanye"],
            ["disbursements", "Pencairan Dana"],
            ["reports", "Laporan"],
            ["audit", "Audit Log"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === key ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {tab === "students" && (
          <div className="space-y-3">
            {students.map((s) => (
              <div key={s.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {s.user?.name} ({s.nim})
                  </p>
                  <p className="text-xs text-slate-600">
                    {s.university} &bull; {s.major} &bull; Status:{" "}
                    <span className="font-bold uppercase">{s.verification_status}</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => reviewStudent(s.id, "approve")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => reviewStudent(s.id, "reject")}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "campaigns" && (
          <div className="space-y-3">
            {campaigns.map((c) => (
              <div key={c.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-slate-900">{c.title}</p>
                  <p className="text-xs text-slate-600">
                    Oleh: {c.user?.name} &bull; Target: {formatRupiah(c.target_amount)} &bull; Status:{" "}
                    <span className="font-bold uppercase">{c.status}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => reviewCampaign(c.id, "approve")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => reviewCampaign(c.id, "reject")}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => reviewCampaign(c.id, "toggle_featured")}
                    className="rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-700"
                  >
                    {c.is_featured ? "Unfeature" : "Feature"}
                  </button>
                  <button
                    onClick={() => reviewCampaign(c.id, "close")}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "disbursements" && (
          <div className="space-y-3">
            {disbursements.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada permintaan pencairan dana.</p>
            ) : (
              disbursements.map((d) => (
                <div key={d.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {formatRupiah(d.amount)} &rarr; {d.bank_name} ({d.account_number_masked})
                    </p>
                    <p className="text-xs text-slate-600">
                      {d.campaign?.title} &bull; a.n. {d.account_holder} &bull; Status:{" "}
                      <span className="font-bold uppercase">{d.status}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => processDisbursement(d.id, "processed")}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Tandai Cair
                    </button>
                    <button
                      onClick={() => processDisbursement(d.id, "failed")}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Gagal
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "reports" && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada laporan masuk.</p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      [{r.reason}] {r.campaign?.title}
                    </p>
                    <p className="text-xs text-slate-600">
                      {r.detail || "-"} &bull; Status: <span className="font-bold uppercase">{r.status}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReport(r.id, "investigating")}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                    >
                      Investigasi
                    </button>
                    <button
                      onClick={() => handleReport(r.id, "resolved")}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Selesai
                    </button>
                    <button
                      onClick={() => handleReport(r.id, "dismissed")}
                      className="rounded-lg bg-slate-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Abaikan
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "audit" && (
          <div className="space-y-2 text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada audit log.</p>
            ) : (
              auditLogs.map((a) => (
                <div key={a.id} className="flex justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                  <div>
                    <span className="font-bold text-slate-900">{a.action}</span>{" "}
                    <span className="text-slate-500">
                      oleh {a.user?.name || "System"} ({a.auditable_type.split("\\").pop()} #{a.auditable_id})
                    </span>
                  </div>
                  <span className="text-slate-400">{formatDate(a.created_at)}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
