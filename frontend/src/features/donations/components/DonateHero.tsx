import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Blob } from "@/components/common/Decor";
import { PiggyBank } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { resolveAssetUrl } from "@/lib/assets";
import type { Campaign } from "@/types";
import { FundingSummary } from "./FundingSummary";

/** Kepala halaman donasi: kampanye yang dibantu beserta kemajuannya. */
export function DonateHero({ campaign }: { campaign: Campaign }) {
  const coverUrl = resolveAssetUrl(campaign.cover_image);

  return (
    <section className="relative isolate overflow-clip border-b-4 border-border bg-highlight bg-grid">
      <div aria-hidden="true" className="absolute -bottom-28 -left-36 -z-10 hidden decor-parallax min-[1400px]:block">
        <Blob className="size-72 text-info" />
      </div>

      <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 pt-6 pb-10 md:grid-cols-[1.2fr_1fr] md:pb-14">
        <div className="min-w-0">
          <Reveal from="left" step={0}>
            <Link href={`/campaigns/${campaign.slug}`} className={buttonVariants({ variant: "neutral", size: "sm" })}>
              <ArrowLeft aria-hidden="true" /> Kembali ke kampanye
            </Link>
          </Reveal>
          <Reveal from="left" step={1} className="mt-6 flex items-center gap-4">
            {coverUrl && (
              <img src={coverUrl} alt="" className="size-20 shrink-0 rounded-base border-2 border-border object-cover md:hidden" />
            )}
            <div className="min-w-0">
              <p className="font-heading">Donasi untuk</p>
              <h1 className="mt-1 text-2xl leading-tight tracking-tight text-balance wrap-anywhere md:text-4xl">{campaign.title}</h1>
            </div>
          </Reveal>
          <Reveal step={2} className="mt-6">
            <Card size="sm">
              <CardContent>
                <FundingSummary campaign={campaign} />
              </CardContent>
            </Card>
          </Reveal>
        </div>

        {/* Margin negatif: celengannya berdiri tepat di garis bawah section */}
        {coverUrl ? (
          <Reveal from="scale" step={2} className="relative isolate -mb-14 hidden self-stretch pb-14 md:flex md:items-center">
            <div className="w-full rotate-2 rounded-base border-4 border-border bg-secondary-background p-3 pb-12 shadow-shadow">
              <img src={coverUrl} alt="" className="aspect-4/3 w-full rounded-base border-2 border-border object-cover" />
            </div>
            <PiggyBank className="absolute right-2 bottom-0 w-36 lg:-right-6" />
          </Reveal>
        ) : (
          <Reveal from="scale" step={2} className="relative isolate -mb-14 hidden self-end md:block">
            <PiggyBank scene className="mx-auto w-full max-w-100" />
          </Reveal>
        )}
      </div>
    </section>
  );
}
