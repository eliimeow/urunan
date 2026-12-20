"use client";

import { useCallback } from "react";
import { Underlined } from "@/components/common/Decor";
import { Reveal } from "@/components/common/Reveal";
import { PaymentChannels } from "@/components/layout/PaymentChannels";
import { CampaignFilters } from "@/features/campaigns/components/CampaignFilters";
import { CampaignGrid } from "@/features/campaigns/components/CampaignGrid";
import { useCampaignBrowser } from "@/features/campaigns/useCampaignBrowser";
import { getLeaderboard } from "@/features/donations/api";
import { getHome } from "@/features/home/api";
import { ClosingCta } from "@/features/home/components/ClosingCta";
import { CommunitySection } from "@/features/home/components/CommunitySection";
import { DonationTicker } from "@/features/home/components/DonationTicker";
import { FaqSection } from "@/features/home/components/FaqSection";
import { HeroSection } from "@/features/home/components/HeroSection";
import { HowItWorks } from "@/features/home/components/HowItWorks";
import { ImpactStats } from "@/features/home/components/ImpactStats";
import { useLoad } from "@/hooks/useLoad";

export default function HomePage() {
  const { categories, category, setCategory, search, setSearch, resetFilters, list } = useCampaignBrowser();
  // Bagian pelengkap: bila gagal dimuat cukup disembunyikan, daftar kampanye tetap tampil
  const home = useLoad(getHome);
  const leaderboard = useLoad(useCallback(() => getLeaderboard("all"), []));

  return (
    <div>
      <HeroSection hero={home.data?.hero} loading={home.loading} />
      <DonationTicker marquee={home.data?.marquee} />
      {(home.loading || home.data) && <ImpactStats stats={home.data?.stats} />}

      <section id="kampanye" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-14">
        <Reveal as="h2" from="left" className="text-3xl">
          Siapa yang ingin <Underlined className="text-main">Anda bantu?</Underlined>
        </Reveal>
        <Reveal as="p" from="left" className="mt-6 leading-relaxed">
          Setiap kampanye sudah ditinjau admin. Baca ceritanya, lalu bantu mulai dari Rp5.000.
        </Reveal>
        <div className="mt-6 mb-8">
          <CampaignFilters
            categories={categories}
            category={category}
            search={search}
            onCategoryChange={setCategory}
            onSearchChange={setSearch}
          />
        </div>
        <CampaignGrid list={list} onResetFilters={search || category ? resetFilters : undefined} />
      </section>

      <HowItWorks />
      <CommunitySection donations={home.data?.recent_donations ?? []} topDonors={leaderboard.data ?? []} />
      <FaqSection faqs={home.data?.faqs ?? []} />
      <ClosingCta />
      <PaymentChannels />
    </div>
  );
}
