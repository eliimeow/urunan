import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CampaignCardSkeleton } from "@/components/common/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CampaignCover } from "@/features/campaigns/components/CampaignCover";
import { FundingSummary } from "@/features/donations/components/FundingSummary";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";

const ROTATE_MS = 6000;

/** Kampanye pilihan yang berganti otomatis; berhenti saat disorot, difokus, atau dijeda. */
export function SpotlightCarousel({ campaigns }: { campaigns: Campaign[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || hovered || campaigns.length < 2) return;
    const timer = setTimeout(() => setIndex((current) => (current + 1) % campaigns.length), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [playing, hovered, index, campaigns.length]);

  const campaign = campaigns[index];
  if (!campaign) return <CampaignCardSkeleton />;

  return (
    <section
      aria-label="Kampanye pilihan"
      className="min-w-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {/* key: kartu baru masuk dengan animasi dan bar dananya terisi ulang */}
      <Card
        key={campaign.id}
        className="group gap-0 overflow-hidden py-0 animate-in duration-700 fade-in slide-in-from-right-6 motion-reduce:animate-none"
      >
        <div className="relative">
          <CampaignCover campaign={campaign} className="h-40" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {campaign.category && <Badge variant="neutral">{campaign.category.name}</Badge>}
            {campaign.is_featured && <Badge className="bg-danger font-heading">Mendesak</Badge>}
          </div>
        </div>
        <div className="p-5">
          <h2 className="line-clamp-2 min-h-[2lh] text-xl leading-snug">{campaign.title}</h2>
          <p className="mt-1 mb-4 truncate text-sm">oleh {campaign.user?.name}</p>
          <FundingSummary campaign={campaign} />
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Link href={`/campaigns/${campaign.slug}/donate`} className={cn(buttonVariants(), "bg-warning")}>
              Donasi
            </Link>
            <Link href={`/campaigns/${campaign.slug}`} className={buttonVariants({ variant: "neutral" })}>
              Baca Cerita
            </Link>
          </div>
        </div>
      </Card>

      {campaigns.length > 1 && (
        <div className="mt-5 flex items-center justify-center gap-1">
          {campaigns.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Tampilkan ${item.title}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className="group/dot rounded-base p-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span
                className={cn(
                  "block h-3 rounded-full border-2 border-border transition-all",
                  i === index ? "w-8 bg-foreground" : "w-3 bg-secondary-background group-hover/dot:bg-warning"
                )}
              />
            </button>
          ))}
          <Button
            variant="noShadow"
            size="icon-xs"
            className="ml-2 bg-secondary-background"
            aria-label={playing ? "Jeda pergantian kampanye" : "Putar pergantian kampanye"}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
        </div>
      )}
    </section>
  );
}
