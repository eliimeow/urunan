import type { ReactNode } from "react";
import { Sparkle, Underlined } from "@/components/common/Decor";
import { DonationJar, FriendsLifting, ReviewArt } from "@/components/common/illustrations";
import { ManagedLink } from "@/components/common/ManagedLink";
import { Reveal } from "@/components/common/Reveal";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CampaignCover } from "@/features/campaigns/components/CampaignCover";
import { FundingSummary } from "@/features/donations/components/FundingSummary";
import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";
import type { HeroCta, HeroIllustration, HeroSlide } from "@/types";

/** Judul yang lebih panjang dari ini memakai huruf lebih kecil agar tinggi hero tetap wajar. */
const LONG_HEADLINE = 45;

/** `alone`: tanpa kartu di bawahnya, jadi tampil besar. */
const ILLUSTRATIONS: Record<HeroIllustration, { render: (className: string) => ReactNode; above: string; alone: string }> = {
  friends: {
    render: (className) => <FriendsLifting className={className} />,
    above: "w-64",
    alone: "max-w-md border-b-4 border-border",
  },
  jar: { render: (className) => <DonationJar className={className} />, above: "mb-3 w-28", alone: "w-56 md:w-72" },
  review: {
    render: (className) => <ReviewArt className={className} />,
    above: "w-44",
    alone: "w-full max-w-sm border-b-4 border-border",
  },
};

export function HeroSlideContent({ slide }: { slide: HeroSlide }) {
  const hasCard = Boolean(slide.campaign || slide.image || slide.card_title);
  const art = slide.illustration && ILLUSTRATIONS[slide.illustration];

  return (
    <div className="mx-auto grid h-full max-w-6xl items-center gap-10 px-4 pt-10 pb-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="min-w-0">
        <Reveal from="above" step={0}>
          <Badge className="max-w-full bg-warning text-sm whitespace-normal">{slide.label}</Badge>
        </Reveal>
        <Headline slide={slide} />
        <Reveal as="p" from="left" step={3} className="mt-9 max-w-xl text-base leading-relaxed break-words md:text-lg">
          {slide.description}
        </Reveal>
        <Reveal from="below" step={5} className="mt-7 flex flex-wrap gap-4">
          {ctasIn(slide, "content").map((cta, i) => (
            <ManagedLink
              key={i}
              label={cta.label}
              target={cta.target}
              href={cta.href}
              className={cn(
                buttonVariants({ variant: i === 0 ? "default" : "neutral", size: "lg" }),
                "h-13 flex-1 px-4 text-base sm:flex-none sm:px-8",
                i === 0 && "bg-warning"
              )}
            />
          ))}
        </Reveal>
      </div>

      <Reveal from="right" step={3} className="min-w-0">
        {/* Di ponsel kartu lebih penting dari ilustrasinya */}
        {art && art.render(cn("mx-auto", hasCard ? cn("hidden lg:block", art.above) : art.alone))}
        {hasCard && <HeroCard slide={slide} />}
      </Reveal>
    </div>
  );
}

function Headline({ slide: { headline, headline_highlight: highlight } }: { slide: HeroSlide }) {
  const underlined = highlight && headline.endsWith(highlight) ? highlight : "";

  return (
    <Reveal
      as="h1"
      from="left"
      step={1}
      className={cn(
        "mt-4 text-4xl tracking-tight text-balance break-words max-[359px]:text-3xl",
        headline.length > LONG_HEADLINE ? "md:text-5xl" : "md:text-6xl"
      )}
    >
      {headline.slice(0, headline.length - underlined.length)}
      {underlined && (
        <span className="relative inline-block">
          <Underlined className="h-3 text-warning md:h-4">{underlined}</Underlined>
          <Sparkle className="absolute bottom-1 left-full ml-5 size-9 decor-twinkle text-secondary-background md:ml-8 md:size-14" />
        </span>
      )}
    </Reveal>
  );
}

function HeroCard({ slide }: { slide: HeroSlide }) {
  const { campaign } = slide;
  const imageUrl = resolveAssetUrl(slide.image);
  const title = slide.card_title ?? campaign?.title;
  const ctas = ctasIn(slide, "card");

  return (
    <Card className="group gap-0 overflow-hidden py-0">
      {campaign ? (
        <div className="relative">
          <CampaignCover campaign={{ ...campaign, cover_image: slide.image ?? campaign.cover_image }} className="h-36" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {campaign.category && <Badge variant="neutral">{campaign.category.name}</Badge>}
            {campaign.is_featured && <Badge className="bg-danger font-heading">Mendesak</Badge>}
          </div>
        </div>
      ) : (
        imageUrl && (
          <img
            src={imageUrl}
            alt={title ? "" : slide.headline}
            className={cn("aspect-video w-full object-cover", (title || ctas.length > 0) && "border-b-2 border-border")}
          />
        )
      )}
      {(title || slide.card_info || ctas.length > 0) && (
        <div className="p-5">
          {title && <h2 className="line-clamp-2 text-xl leading-snug break-words">{title}</h2>}
          {campaign?.user && <p className="mt-1 truncate text-sm">oleh {campaign.user.name}</p>}
          {slide.card_info && <p className="mt-1 text-sm break-words">{slide.card_info}</p>}
          {campaign && (
            <div className="mt-4">
              <FundingSummary campaign={campaign} />
            </div>
          )}
          {ctas.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-3">
              {ctas.map((cta, i) => (
                <ManagedLink
                  key={i}
                  label={cta.label}
                  target={cta.target}
                  href={cta.href}
                  className={cn(buttonVariants({ variant: i === 0 ? "default" : "neutral" }), "h-11 flex-1", i === 0 && "bg-warning")}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

const ctasIn = (slide: HeroSlide, placement: HeroCta["placement"]) => slide.ctas.filter((cta) => cta.placement === placement);
