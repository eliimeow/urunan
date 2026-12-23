import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Asterisk, Blob, Starburst } from "@/components/common/Decor";
import { Hint } from "@/components/common/Hint";
import { CardArt } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import type { Campaign, CampaignEngagement } from "@/types";
import { categoryArt } from "../category-icon";
import { campaignPhotos, coverColor, fundingPercent, isPublished } from "../utils";
import { CampaignGallery } from "./CampaignGallery";
import { CampaignMilestone } from "./CampaignMilestone";
import { EngagementBar } from "./EngagementBar";

interface CampaignHeroProps {
  campaign: Campaign;
  engagement: CampaignEngagement;
  isSaved: boolean;
}

/** Kepala halaman kampanye: judul, penggalang dana, dan foto atau gambar kategorinya. */
export function CampaignHero({ campaign, engagement, isSaved }: CampaignHeroProps) {
  const student = campaign.user?.student_profile;

  return (
    // Bukan cn(): warna dan garis kotak dianggap sama-sama latar, jadi salah satunya dibuang
    <section className={`relative isolate overflow-clip border-b-4 border-border bg-grid ${coverColor(campaign)}`}>
      <div aria-hidden="true" className="absolute -bottom-28 -left-40 -z-10 hidden decor-parallax min-[1400px]:block">
        <Blob className="size-80 text-highlight" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-10 px-4 pt-6 pb-12 lg:grid-cols-[1.15fr_1fr] lg:pb-16">
        <div className="min-w-0">
          <Reveal from="above" step={0}>
            <Link href="/#kampanye" className={buttonVariants({ variant: "neutral", size: "sm" })}>
              <ArrowLeft aria-hidden="true" /> Semua kampanye
            </Link>
          </Reveal>

          <Reveal from="left" step={1} className="mt-7 flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{campaign.category?.name}</Badge>
            {campaign.is_featured && <Badge className="bg-danger font-heading">Mendesak</Badge>}
            <CampaignMilestone campaign={campaign} />
            {student?.verification_status === "approved" && (
              <Hint label="KTM dan identitas sudah diperiksa admin">
                <span>
                  <Badge className="bg-main">Mahasiswa Terverifikasi</Badge>
                </span>
              </Hint>
            )}
          </Reveal>

          <Reveal
            as="h1"
            from="left"
            step={2}
            className="mt-4 text-3xl leading-tight tracking-tight text-balance wrap-anywhere md:text-5xl"
          >
            {campaign.title}
          </Reveal>
          <Reveal as="p" from="left" step={3} className="mt-4 max-w-xl leading-relaxed wrap-anywhere md:text-lg">
            {campaign.short_description}
          </Reveal>

          <Reveal step={4} className="mt-6 max-w-md">
            <FundraiserChip campaign={campaign} />
          </Reveal>
          <Reveal step={5}>
            <EngagementBar campaign={campaign} initial={engagement} initialSaved={isSaved} />
          </Reveal>
        </div>

        <Reveal from="scale" step={3} className="min-w-0">
          <HeroPicture campaign={campaign} />
        </Reveal>
      </div>
    </section>
  );
}

function FundraiserChip({ campaign }: { campaign: Campaign }) {
  const { user } = campaign;
  if (!user) return null;

  const student = user.student_profile;
  const box = "flex items-center gap-3 rounded-base border-2 border-border bg-secondary-background p-3 shadow-shadow";
  const content = (
    <>
      <UserAvatar name={user.name} src={user.avatar} size="lg" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs">Penggalang dana</span>
        <span className="block truncate font-heading">{user.name}</span>
        {student && (
          <span className="block text-sm wrap-anywhere">{[student.major, student.university].filter(Boolean).join(", ")}</span>
        )}
      </span>
    </>
  );

  if (!isPublished(campaign)) return <div className={box}>{content}</div>;

  return (
    <Link
      href={`/fundraisers/${campaign.user_id}`}
      className={`${box} group transition-all hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none`}
    >
      {content}
      <ArrowRight
        className="size-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </Link>
  );
}

/** Foto dalam bingkai miring; tanpa foto, gambar sesuai kategorinya. */
function HeroPicture({ campaign }: { campaign: Campaign }) {
  if (campaignPhotos(campaign).length > 0) {
    return (
      <div className="relative mx-auto max-w-lg rotate-2 rounded-base border-4 border-border bg-secondary-background p-3 pb-8 shadow-shadow">
        {/* Galeri sudah punya garis bawah sendiri */}
        <div className="border-x-2 border-t-2 border-border">
          <CampaignGallery campaign={campaign} />
        </div>
        <PercentSticker campaign={campaign} className="-right-3 -bottom-10 sm:-right-8" />
      </div>
    );
  }

  return (
    <div className="relative isolate mx-auto flex aspect-5/4 max-w-sm items-center justify-center lg:max-w-lg">
      <Blob className="absolute inset-0 -z-10 size-full text-secondary-background" />
      <CardArt name={categoryArt(campaign.category?.icon)} className="w-4/5 decor-float" />
      <Asterisk className="absolute top-2 right-4 size-10 decor-spin text-highlight lg:size-14" />
      <PercentSticker campaign={campaign} className="-bottom-4 left-0" />
    </div>
  );
}

/** Angkanya sudah ada di kartu donasi, jadi stiker ini tidak dibacakan. */
function PercentSticker({ campaign, className }: { campaign: Campaign; className: string }) {
  const percent = fundingPercent(campaign);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute flex size-28 -rotate-12 items-center justify-center lg:size-32 ${className}`}
    >
      <Starburst className="absolute inset-0 size-full decor-spin text-danger" />
      <span className="relative text-center leading-tight">
        {/* Angka ribuan diperkecil supaya tetap di dalam stiker */}
        <span className={`block font-heading ${percent < 1000 ? "text-2xl" : "text-base"}`}>{formatNumber(percent)}%</span>
        <span className="block text-xs font-heading">terkumpul</span>
      </span>
    </div>
  );
}
