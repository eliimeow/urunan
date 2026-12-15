"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  apiFetch,
  daysRemaining,
  formatDate,
  formatRupiah,
  resolveAssetUrl,
} from "@/lib/api";
import type { Campaign, PublicDonation } from "@/types/urunan";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

const PRESET_AMOUNTS = [25000, 50000, 100000, 250000];

export default function CampaignDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, token } = useAuth();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [recentDonations, setRecentDonations] = useState<PublicDonation[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"story" | "updates" | "donors">("story");

  // Donation form
  const [amount, setAmount] = useState<number>(50000);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState("");
  const [donating, setDonating] = useState(false);
  const [donateError, setDonateError] = useState<string | null>(null);

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("fraud");
  const [reportDetail, setReportDetail] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    try {
      const data = await apiFetch<{ campaign: Campaign; recent_donations: PublicDonation[] }>(
        `/api/campaigns/${params.slug}`
      );
      setCampaign(data.campaign);
      setRecentDonations(data.recent_donations);
    } catch {
      setCampaign(null);
    } finally {
      setLoading(false);
    }
  }, [params.slug]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  function loadSnapScript(snapJsUrl: string, clientKey: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.snap) {
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = snapJsUrl;
      script.setAttribute("data-client-key", clientKey);
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Gagal memuat Midtrans Snap."));
      document.body.appendChild(script);
    });
  }

  async function handleDonate(e: FormEvent) {
    e.preventDefault();
    if (!campaign) return;

    if (!user || !token) {
      router.push(`/login?next=/campaigns/${campaign.slug}`);
      return;
    }

    setDonateError(null);
    setDonating(true);

    try {
      const res = await apiFetch<{
        donation: { order_id: string };
        snap_token: string;
        snap_redirect_url: string | null;
        client_key: string;
        snap_js_url: string;
      }>(`/api/campaigns/${campaign.id}/donate`, {
        method: "POST",
        token,
        body: JSON.stringify({
          amount: Number(amount),
          is_anonymous: isAnonymous,
          message: message.trim() || null,
        }),
      });

      const orderId = res.donation.order_id;

      if (res.client_key && res.snap_js_url && res.snap_token) {
        try {
          await loadSnapScript(res.snap_js_url, res.client_key);
          if (window.snap) {
            window.snap.pay(res.snap_token, {
              onSuccess: () => router.push(`/donations/${orderId}?refresh=1`),
              onPending: () => router.push(`/donations/${orderId}`),
              onError: () => router.push(`/donations/${orderId}`),
              onClose: () => router.push(`/donations/${orderId}`),
            });
            return;
          }
        } catch {
          // fallback to redirect URL below
        }
      }

      if (res.snap_redirect_url) {
        window.location.href = res.snap_redirect_url;
      } else {
        router.push(`/donations/${orderId}`);
      }
    } catch (err) {
      setDonateError(err instanceof Error ? err.message : "Gagal memproses donasi.");
    } finally {
      setDonating(false);
    }
  }

  async function handleReport(e: FormEvent) {
    e.preventDefault();
    if (!campaign) return;
    setReportStatus(null);
    try {
      await apiFetch(`/api/campaigns/${campaign.id}/report`, {
        method: "POST",
        token,
        body: JSON.stringify({
          reason: reportReason,
          detail: reportDetail,
        }),
      });
      setReportStatus("Laporan terkirim. Terima kasih telah membantu menjaga platform.");
      setReportDetail("");
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : "Gagal mengirim laporan.");
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Memuat kampanye...</div>;
  }

  if (!campaign) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Kampanye tidak ditemukan</h1>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-emerald-700 hover:underline">
          &larr; Kembali ke beranda
        </Link>
      </div>
    );
  }

  const percent = Math.min(
    100,
    Math.round((campaign.collected_amount / Math.max(1, campaign.target_amount)) * 100)
  );
  const coverUrl = resolveAssetUrl(campaign.cover_image);
  const daysLeft = daysRemaining(campaign.deadline_at);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-4 text-xs text-slate-500">
        <Link href="/" className="hover:underline">
          Beranda
        </Link>{" "}
        / <span>{campaign.category?.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left: Campaign Info */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="h-64 w-full bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 sm:h-80">
              {coverUrl ? (
                <img src={coverUrl} alt={campaign.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center p-6 text-center text-white">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wider opacity-85">
                      {campaign.category?.name}
                    </p>
                    <h2 className="mt-2 text-2xl font-bold">{campaign.title}</h2>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {campaign.category?.name}
                </span>
                {campaign.user?.student_profile?.verification_status === "approved" && (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    Mahasiswa Terverifikasi &bull; {campaign.user.student_profile.university}
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-extrabold text-slate-900 md:text-3xl">
                {campaign.title}
              </h1>
              <p className="mt-2 text-sm text-slate-600">{campaign.short_description}</p>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <div>
                  Penggalang dana:{" "}
                  <span className="font-semibold text-slate-800">{campaign.user?.name}</span>
                  {campaign.user?.student_profile?.major && (
                    <span> ({campaign.user.student_profile.major})</span>
                  )}
                </div>
                <button
                  onClick={() => setReportOpen(true)}
                  className="font-semibold text-rose-600 hover:underline"
                >
                  Laporkan Kampanye
                </button>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex gap-2 border-b border-slate-200 pb-3">
              <button
                onClick={() => setTab("story")}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${
                  tab === "story" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Cerita
              </button>
              <button
                onClick={() => setTab("updates")}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${
                  tab === "updates" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Kabar Terbaru ({campaign.updates?.length ?? 0})
              </button>
              <button
                onClick={() => setTab("donors")}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${
                  tab === "donors" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Donatur ({campaign.donors_count})
              </button>
            </div>

            {tab === "story" && (
              <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {campaign.story}
              </div>
            )}

            {tab === "updates" && (
              <div className="space-y-4">
                {!campaign.updates || campaign.updates.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada kabar terbaru dari penggalang dana.</p>
                ) : (
                  campaign.updates.map((upd) => (
                    <div key={upd.id} className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-400">{formatDate(upd.created_at)}</p>
                      <h3 className="mt-1 text-base font-bold text-slate-900">{upd.title}</h3>
                      <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{upd.content}</p>
                      {upd.image && (
                        <img
                          src={resolveAssetUrl(upd.image) ?? ""}
                          alt={upd.title}
                          className="mt-3 max-h-64 rounded-xl object-cover"
                        />
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "donors" && (
              <div className="space-y-3">
                {recentDonations.length === 0 ? (
                  <p className="text-sm text-slate-500">Jadilah donatur pertama untuk kampanye ini!</p>
                ) : (
                  recentDonations.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-start justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{d.donor_name}</p>
                        {d.message && <p className="mt-1 text-xs text-slate-600">&ldquo;{d.message}&rdquo;</p>}
                        <p className="mt-1 text-[11px] text-slate-400">{formatDate(d.paid_at)}</p>
                      </div>
                      <span className="text-sm font-bold text-emerald-700">
                        {formatRupiah(d.amount)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Donation Sidebar */}
        <div className="space-y-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Terkumpul</p>
            <p className="text-2xl font-extrabold text-emerald-700">
              {formatRupiah(campaign.collected_amount)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              dari target <span className="font-semibold">{formatRupiah(campaign.target_amount)}</span>
            </p>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${percent}%` }}
              />
            </div>

            <div className="mt-3 flex justify-between text-xs font-semibold text-slate-700">
              <span>{campaign.donors_count} donatur</span>
              <span>{daysLeft > 0 ? `${daysLeft} hari tersisa` : "Berakhir"}</span>
            </div>

            <form onSubmit={handleDonate} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Pilih Nominal Donasi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setAmount(preset)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        amount === preset
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {formatRupiah(preset)}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="mt-2.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Doa / Pesan Dukungan (opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Semoga lekas membaik dan lancar kuliahnya..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                Sembunyikan nama saya (tampil sebagai Hamba Allah)
              </label>

              {donateError && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {donateError}
                </div>
              )}

              <button
                type="submit"
                disabled={donating || campaign.status !== "active"}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                {!user
                  ? "Masuk untuk Donasi"
                  : donating
                  ? "Menyiapkan Midtrans..."
                  : `Donasi ${formatRupiah(amount)}`}
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 opacity-75">
                <img src="/images/payment/qris.svg" alt="QRIS" className="h-4" />
                <img src="/images/payment/bca.svg" alt="BCA" className="h-4" />
                <img src="/images/payment/bni.svg" alt="BNI" className="h-4" />
                <img src="/images/payment/bri.svg" alt="BRI" className="h-4" />
                <img src="/images/payment/ovo.svg" alt="OVO" className="h-4" />
                <img src="/images/payment/dana.svg" alt="DANA" className="h-4" />
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Laporkan Kampanye</h3>
            <p className="mt-1 text-xs text-slate-500">
              Jika Anda menemukan kejanggalan, sampaikan kepada tim moderasi kami.
            </p>
            <form onSubmit={handleReport} className="mt-4 space-y-3">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="fraud">Indikasi Penipuan</option>
                <option value="false_info">Informasi Tidak Benar</option>
                <option value="inappropriate">Konten Tidak Pantas</option>
                <option value="duplicate">Kampanye Duplikat</option>
                <option value="other">Lainnya</option>
              </select>
              <textarea
                rows={3}
                value={reportDetail}
                onChange={(e) => setReportDetail(e.target.value)}
                placeholder="Jelaskan detail laporan Anda..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              {reportStatus && <p className="text-xs font-medium text-emerald-700">{reportStatus}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Kirim Laporan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
