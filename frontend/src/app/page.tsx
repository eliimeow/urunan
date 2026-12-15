"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CampaignCard from "@/components/CampaignCard";
import { apiFetch } from "@/lib/api";
import type { Campaign, Category } from "@/types/urunan";

const PAYMENT_LOGOS = [
  { name: "QRIS", src: "/images/payment/qris.svg" },
  { name: "BCA", src: "/images/payment/bca.svg" },
  { name: "BNI", src: "/images/payment/bni.svg" },
  { name: "BRI", src: "/images/payment/bri.svg" },
  { name: "Mandiri", src: "/images/payment/mandiri.svg" },
  { name: "Permata", src: "/images/payment/permata.svg" },
  { name: "OVO", src: "/images/payment/ovo.svg" },
  { name: "DANA", src: "/images/payment/dana.svg" },
  { name: "Alfamart", src: "/images/payment/alfamart.svg" },
  { name: "Indomaret", src: "/images/payment/indomaret.svg" },
];

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ categories: Category[] }>("/api/categories")
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory) params.set("category", selectedCategory);
    if (search.trim()) params.set("search", search.trim());

    apiFetch<{ data: Campaign[] }>(`/api/campaigns?${params.toString()}`)
      .then((res) => setCampaigns(res.data || []))
      .catch(() => setCampaigns([]))
      .finally(() => setLoading(false));
  }, [selectedCategory, search]);

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              Gotong Royong Mahasiswa Indonesia
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 md:text-5xl">
              Bantu Mahasiswa Bertahan &amp; Terus Kuliah
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 md:text-lg">
              Urunan menghubungkan mahasiswa yang menghadapi kondisi darurat — makanan harian,
              pengobatan, hingga kebutuhan mendadak — dengan para donatur secara aman dan
              transparan.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#kampanye"
                className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Mulai Berdonasi
              </a>
              <Link
                href="/dashboard"
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Galang Dana Mahasiswa
              </Link>
            </div>
          </div>

          {/* Search & Category Pills */}
          <div id="kampanye" className="mt-10 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kampanye darurat, pengobatan, atau kebutuhan mahasiswa..."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCategory("")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === ""
                    ? "bg-emerald-600 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                Semua Kategori
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedCategory === cat.slug
                      ? "bg-emerald-600 text-white"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Campaign Grid */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Kampanye Aktif</h2>
          <Link href="/leaderboard" className="text-sm font-semibold text-emerald-700 hover:underline">
            Lihat Leaderboard Donatur &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              Belum ada kampanye yang sesuai dengan pencarian Anda.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        )}
      </section>

      {/* Payment Channels */}
      <section className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Pembayaran Aman via Midtrans
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
            {PAYMENT_LOGOS.map((item) => (
              <div
                key={item.name}
                className="flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5"
              >
                <img src={item.src} alt={item.name} className="h-5 w-auto object-contain" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
