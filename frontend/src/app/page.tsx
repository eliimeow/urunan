"use client";

import Link from "next/link";
import { PaymentChannels } from "@/components/layout/PaymentChannels";
import { CampaignFilters } from "@/features/campaigns/components/CampaignFilters";
import { CampaignGrid } from "@/features/campaigns/components/CampaignGrid";
import { useCampaignBrowser } from "@/features/campaigns/useCampaignBrowser";

export default function HomePage() {
  const { categories, campaigns, category, setCategory, search, setSearch, loading } =
    useCampaignBrowser();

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

          <CampaignFilters
            categories={categories}
            category={category}
            search={search}
            onCategoryChange={setCategory}
            onSearchChange={setSearch}
          />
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

        <CampaignGrid campaigns={campaigns} loading={loading} />
      </section>

      <PaymentChannels />
    </div>
  );
}
