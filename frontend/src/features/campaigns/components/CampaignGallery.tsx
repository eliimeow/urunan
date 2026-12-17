import { useState } from "react";
import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { coverColor } from "../utils";

/** Gambar utama beserta thumbnail bila kampanye punya lebih dari satu foto. */
export function CampaignGallery({ campaign }: { campaign: Campaign }) {
  const [selected, setSelected] = useState(0);

  // Sampul bisa juga merupakan salah satu foto galeri
  const paths = [campaign.cover_image, ...(campaign.images ?? []).map((image) => image.path)];
  const urls = Array.from(new Set(paths))
    .map(resolveAssetUrl)
    .filter((url): url is string => url !== null);
  const activeUrl = urls[selected] ?? urls[0];

  return (
    <>
      <div className={cn("h-64 w-full border-b-2 border-border sm:h-96", coverColor(campaign))}>
        {activeUrl ? (
          <a href={activeUrl} target="_blank" rel="noreferrer" aria-label="Buka gambar ukuran penuh">
            <img src={activeUrl} alt={campaign.title} className="h-full w-full object-contain" />
          </a>
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <p className="text-3xl font-heading">
              {campaign.user?.student_profile?.university ?? campaign.category?.name}
            </p>
          </div>
        )}
      </div>

      {urls.length > 1 && (
        <div className="flex gap-2 overflow-x-auto border-b-2 border-border p-3">
          {urls.map((url, index) => (
            <button
              key={url}
              type="button"
              aria-label={`Tampilkan foto ${index + 1}`}
              aria-pressed={url === activeUrl}
              onClick={() => setSelected(index)}
              className={cn(
                "size-16 shrink-0 overflow-hidden rounded-base border-2 border-border",
                url === activeUrl ? "ring-2 ring-ring ring-offset-1" : "opacity-60 hover:opacity-100"
              )}
            >
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
