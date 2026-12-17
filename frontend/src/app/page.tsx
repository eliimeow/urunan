"use client";

import Link from "next/link";
import { PaymentChannels } from "@/components/layout/PaymentChannels";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CampaignFilters } from "@/features/campaigns/components/CampaignFilters";
import { CampaignGrid } from "@/features/campaigns/components/CampaignGrid";
import { useCampaignBrowser } from "@/features/campaigns/useCampaignBrowser";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const { categories, category, setCategory, search, setSearch, list } = useCampaignBrowser();

  return (
    <div>
      {/* Hero */}
      <section className="border-b-4 border-border bg-main bg-grid">
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="max-w-3xl">
            <Badge className="bg-warning text-sm">Gotong Royong Mahasiswa Indonesia</Badge>
            <h1 className="mt-4 text-4xl tracking-tight text-balance md:text-6xl">
              Bantu Mahasiswa Bertahan &amp; Terus Kuliah
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed md:text-lg">
              Urunan menghubungkan mahasiswa yang menghadapi kondisi darurat — makanan harian,
              pengobatan, hingga kebutuhan mendadak — dengan para donatur secara aman dan
              transparan.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <a
                href="#kampanye"
                className={cn(buttonVariants({ size: "lg" }), "bg-warning")}
              >
                Mulai Berdonasi
              </a>
              <Link
                href="/dashboard"
                className={buttonVariants({ variant: "neutral", size: "lg" })}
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
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl">Kampanye Aktif</h2>
          <Link href="/leaderboard" className="text-sm text-link">
            Lihat Leaderboard Donatur &rarr;
          </Link>
        </div>

        <CampaignGrid list={list} />
      </section>

      <PaymentChannels />
    </div>
  );
}
