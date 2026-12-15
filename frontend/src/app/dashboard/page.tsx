"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch, formatDate, formatRupiah } from "@/lib/api";
import type { Campaign, Category, Donation, StudentProfile } from "@/types/urunan";

export default function DashboardPage() {
  const router = useRouter();
  const { user, token, loading: authLoading, refreshUser } = useAuth();

  const [tab, setTab] = useState<"donations" | "kyc" | "campaigns">("donations");
  const [donations, setDonations] = useState<Donation[]>([]);
  const [myCampaigns, setMyCampaigns] = useState<Campaign[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Student KYC form
  const [nim, setNim] = useState("");
  const [university, setUniversity] = useState("");
  const [faculty, setFaculty] = useState("");
  const [major, setMajor] = useState("");
  const [entryYear, setEntryYear] = useState("2022");
  const [campusEmail, setCampusEmail] = useState("");
  const [bankName, setBankName] = useState("BCA");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [ktmFile, setKtmFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);

  // Create campaign form
  const [catId, setCatId] = useState("");
  const [title, setTitle] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [story, setStory] = useState("");
  const [targetAmount, setTargetAmount] = useState("1000000");
  const [deadlineAt, setDeadlineAt] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);

  // Quick update / doc / disbursement per campaign
  const [activeCampaignId, setActiveCampaignId] = useState<number | null>(null);
  const [updTitle, setUpdTitle] = useState("");
  const [updContent, setUpdContent] = useState("");
  const [docType, setDocType] = useState("supporting");
  const [docTitle, setDocTitle] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [disbAmount, setDisbAmount] = useState("");
  const [disbNote, setDisbNote] = useState("");

  const loadData = useCallback(async () => {
    if (!token || !user) return;
    try {
      const [donRes, profRes, catRes] = await Promise.all([
        apiFetch<{ data: Donation[] }>("/api/my/donations", { token }),
        apiFetch<{ profile: StudentProfile | null }>("/api/student/profile", { token }),
        apiFetch<{ categories: Category[] }>("/api/categories"),
      ]);
      setDonations(donRes.data || []);
      setProfile(profRes.profile);
      setCategories(catRes.categories || []);
      if (catRes.categories?.[0] && !catId) {
        setCatId(String(catRes.categories[0].id));
      }

      if (profRes.profile) {
        setNim(profRes.profile.nim);
        setUniversity(profRes.profile.university);
        setFaculty(profRes.profile.faculty || "");
        setMajor(profRes.profile.major);
        setEntryYear(String(profRes.profile.entry_year || 2022));
        setCampusEmail(profRes.profile.campus_email || "");
        setBankName(profRes.profile.bank_name || "BCA");
        setAccountHolder(profRes.profile.account_holder || "");
      }

      if (user.role === "student" || user.role === "admin") {
        const cmpRes = await apiFetch<{ campaigns: Campaign[] }>("/api/my/campaigns", { token });
        setMyCampaigns(cmpRes.campaigns || []);
      }
    } catch {
      // ignore
    }
  }, [token, user, catId]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/dashboard");
      return;
    }
    if (!authLoading && user) {
      loadData();
    }
  }, [authLoading, user, router, loadData]);

  async function handleKycSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setFeedback(null);

    const fd = new FormData();
    fd.append("nim", nim);
    fd.append("university", university);
    if (faculty) fd.append("faculty", faculty);
    fd.append("major", major);
    if (entryYear) fd.append("entry_year", entryYear);
    if (campusEmail) fd.append("campus_email", campusEmail);
    fd.append("bank_name", bankName);
    fd.append("account_number", accountNumber);
    fd.append("account_holder", accountHolder);
    if (ktmFile) fd.append("ktm", ktmFile);
    if (selfieFile) fd.append("selfie", selfieFile);

    try {
      const res = await apiFetch<{ message: string }>("/api/student/profile", {
        method: "POST",
        token,
        body: fd,
      });
      setFeedback(res.message);
      await refreshUser();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim verifikasi.");
    }
  }

  async function handleCreateCampaign(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setFeedback(null);

    const fd = new FormData();
    fd.append("category_id", catId);
    fd.append("title", title);
    fd.append("short_description", shortDesc);
    fd.append("story", story);
    fd.append("target_amount", targetAmount);
    fd.append("deadline_at", deadlineAt);
    fd.append("submit_for_review", "1");
    if (coverFile) fd.append("cover_image", coverFile);

    try {
      const res = await apiFetch<{ message: string }>("/api/campaigns", {
        method: "POST",
        token,
        body: fd,
      });
      setFeedback(res.message);
      setTitle("");
      setShortDesc("");
      setStory("");
      setCoverFile(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat kampanye.");
    }
  }

  async function handleAddUpdate(e: FormEvent, campaignId: number) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/campaigns/${campaignId}/updates`, {
        method: "POST",
        token,
        body: JSON.stringify({ title: updTitle, content: updContent }),
      });
      setFeedback(res.message);
      setUpdTitle("");
      setUpdContent("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah kabar terbaru.");
    }
  }

  async function handleUploadDoc(e: FormEvent, campaignId: number) {
    e.preventDefault();
    if (!token || !docFile) return;
    setError(null);
    setFeedback(null);
    const fd = new FormData();
    fd.append("type", docType);
    if (docTitle) fd.append("title", docTitle);
    fd.append("file", docFile);
    try {
      const res = await apiFetch<{ message: string }>(`/api/campaigns/${campaignId}/documents`, {
        method: "POST",
        token,
        body: fd,
      });
      setFeedback(res.message);
      setDocTitle("");
      setDocFile(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah dokumen.");
    }
  }

  async function handleRequestDisbursement(e: FormEvent, campaignId: number) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/campaigns/${campaignId}/disbursements`, {
        method: "POST",
        token,
        body: JSON.stringify({ amount: Number(disbAmount), note: disbNote || null }),
      });
      setFeedback(res.message);
      setDisbAmount("");
      setDisbNote("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengajukan pencairan dana.");
    }
  }

  if (authLoading || !user) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">Memuat dashboard...</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Halo, {user.name}</h1>
          <p className="text-xs text-slate-500">
            Peran: <span className="font-semibold uppercase text-emerald-700">{user.role}</span> &bull;{" "}
            {user.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab("donations")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "donations" ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            Riwayat Donasi
          </button>
          <button
            onClick={() => setTab("kyc")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "kyc" ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            Verifikasi Mahasiswa
          </button>
          {(user.role === "student" || user.role === "admin") && (
            <button
              onClick={() => setTab("campaigns")}
              className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                tab === "campaigns" ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              Kampanye Saya
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* TAB 1: DONATIONS */}
      {tab === "donations" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Riwayat Donasi Saya</h2>
          {donations.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Anda belum memiliki riwayat donasi.{" "}
              <Link href="/" className="font-semibold text-emerald-700 hover:underline">
                Jelajahi kampanye
              </Link>
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {donations.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      href={`/campaigns/${d.campaign?.slug}`}
                      className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                    >
                      {d.campaign?.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">
                      Order: {d.order_id} &bull; {formatDate(d.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-emerald-700">
                      {formatRupiah(d.amount)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase text-slate-700">
                      {d.status}
                    </span>
                    <Link
                      href={`/donations/${d.order_id}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STUDENT KYC */}
      {tab === "kyc" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Verifikasi Identitas Mahasiswa</h2>
              <p className="mt-1 text-xs text-slate-500">
                Diperlukan sebelum Anda dapat membuat kampanye penggalangan dana.
              </p>
            </div>
            {profile && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                  profile.verification_status === "approved"
                    ? "bg-emerald-100 text-emerald-800"
                    : profile.verification_status === "rejected"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {profile.verification_status}
              </span>
            )}
          </div>

          {profile?.rejection_reason && (
            <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
              Alasan penolakan: {profile.rejection_reason}
            </div>
          )}

          <form onSubmit={handleKycSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">NIM</label>
              <input
                required
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Universitas</label>
              <input
                required
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Fakultas</label>
              <input
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Program Studi</label>
              <input
                required
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tahun Masuk</label>
              <input
                type="number"
                value={entryYear}
                onChange={(e) => setEntryYear(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email Kampus</label>
              <input
                type="email"
                value={campusEmail}
                onChange={(e) => setCampusEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Bank</label>
              <input
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="BCA / BRI / BNI / Mandiri"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">No. Rekening</label>
              <input
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Nomor rekening penerima pencairan"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Pemilik Rekening</label>
              <input
                required
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Foto KTM (JPG/PNG)</label>
              <input
                type="file"
                accept="image/*"
                required={!profile}
                onChange={(e) => setKtmFile(e.target.files?.[0] || null)}
                className="w-full text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Selfie dengan KTM</label>
              <input
                type="file"
                accept="image/*"
                required={!profile}
                onChange={(e) => setSelfieFile(e.target.files?.[0] || null)}
                className="w-full text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                {profile ? "Perbarui Pengajuan Verifikasi" : "Kirim Verifikasi Mahasiswa"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: MY CAMPAIGNS */}
      {tab === "campaigns" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Buat Kampanye Baru</h2>
            <form onSubmit={handleCreateCampaign} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Kategori</label>
                <select
                  value={catId}
                  onChange={(e) => setCatId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Target Dana (Rp)</label>
                <input
                  type="number"
                  min={10000}
                  required
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Judul Kampanye</label>
                <input
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ringkasan Singkat</label>
                <input
                  required
                  maxLength={300}
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Cerita Lengkap</label>
                <textarea
                  required
                  rows={4}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Batas Waktu</label>
                <input
                  type="date"
                  required
                  value={deadlineAt}
                  onChange={(e) => setDeadlineAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Gambar Sampul</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  className="w-full text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Ajukan Kampanye
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-4">
            {myCampaigns.map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                      {c.status}
                    </span>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">{c.title}</h3>
                    <p className="text-xs text-slate-500">
                      Terkumpul {formatRupiah(c.collected_amount)} / {formatRupiah(c.target_amount)}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveCampaignId(activeCampaignId === c.id ? null : c.id)}
                    className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {activeCampaignId === c.id ? "Tutup Kelola" : "Kelola Bukti, Update & Cairkan"}
                  </button>
                </div>

                {activeCampaignId === c.id && (
                  <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-3">
                    <form onSubmit={(e) => handleUploadDoc(e, c.id)} className="space-y-2 rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-bold text-slate-800">Upload Bukti Pendukung</p>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      >
                        <option value="medical">Surat Dokter / Medis</option>
                        <option value="receipt">Nota / Kwitansi</option>
                        <option value="supporting">Dokumen Pendukung</option>
                        <option value="other">Lainnya</option>
                      </select>
                      <input
                        placeholder="Judul dokumen"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <input
                        type="file"
                        required
                        onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                        className="w-full text-[11px]"
                      />
                      <button className="w-full rounded-lg bg-slate-800 py-1.5 text-xs font-semibold text-white">
                        Upload Bukti
                      </button>
                    </form>

                    <form onSubmit={(e) => handleAddUpdate(e, c.id)} className="space-y-2 rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-bold text-slate-800">Kabar Terbaru</p>
                      <input
                        required
                        placeholder="Judul kabar"
                        value={updTitle}
                        onChange={(e) => setUpdTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <textarea
                        required
                        rows={2}
                        placeholder="Tulis perkembangan kondisi..."
                        value={updContent}
                        onChange={(e) => setUpdContent(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <button className="w-full rounded-lg bg-emerald-600 py-1.5 text-xs font-semibold text-white">
                        Publikasikan Update
                      </button>
                    </form>

                    <form onSubmit={(e) => handleRequestDisbursement(e, c.id)} className="space-y-2 rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-bold text-slate-800">Ajukan Pencairan Dana</p>
                      <input
                        type="number"
                        min={10000}
                        required
                        placeholder="Nominal (Rp)"
                        value={disbAmount}
                        onChange={(e) => setDisbAmount(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <input
                        placeholder="Catatan penggunaan dana"
                        value={disbNote}
                        onChange={(e) => setDisbNote(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <button className="w-full rounded-lg bg-blue-600 py-1.5 text-xs font-semibold text-white">
                        Ajukan Pencairan
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
