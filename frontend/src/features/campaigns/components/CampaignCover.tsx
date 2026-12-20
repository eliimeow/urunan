import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { categoryIcon } from "../category-icon";
import { coverColor } from "../utils";

/** Foto sampul; bila tidak ada, ikon kategori dan nama kampus di atas warna kategorinya. */
export function CampaignCover({ campaign, className }: { campaign: Campaign; className?: string }) {
  const url = resolveAssetUrl(campaign.cover_image);
  const Icon = categoryIcon(campaign.category);

  return (
    <div className={cn("w-full overflow-hidden border-b-2 border-border", coverColor(campaign), className)}>
      {url ? (
        <img
          src={url}
          alt={campaign.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-400 group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-grid px-4 pt-8 text-center">
          <span className="flex size-14 items-center justify-center rounded-base border-2 border-border bg-secondary-background shadow-shadow transition-transform group-hover:-rotate-6 motion-reduce:transition-none">
            <Icon className="size-7" aria-hidden="true" />
          </span>
          <p className="line-clamp-1 font-heading">
            {campaign.user?.student_profile?.university ?? "Kampus Indonesia"}
          </p>
        </div>
      )}
    </div>
  );
}
