import { ArrowRight } from "lucide-react";
import { Sparkle } from "@/components/common/Decor";
import { TierBadge } from "@/components/common/TierBadge";
import type { TierChange } from "@/types";

/** Ucapan di halaman donasi yang menaikkan tier: badge lama, lalu badge baru muncul menyusul. */
export function TierUpNotice({ change }: { change: TierChange }) {
  return (
    <div className="relative mt-5 rounded-base border-2 border-border bg-highlight/20 p-4 text-center">
      <Sparkle className="absolute -top-3 left-4 size-7 decor-twinkle text-warning" />
      <Sparkle className="absolute right-4 -bottom-3 size-6 decor-twinkle text-highlight" />
      <p className="text-lg font-heading">Selamat, tier Anda naik!</p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <TierBadge tier={change.from} size="sm" />
        <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        <span className="sr-only">menjadi</span>
        <TierBadge
          tier={change.to}
          className="motion-safe:animate-[icon-pop_900ms_cubic-bezier(0.22,1,0.36,1)_700ms_backwards]"
        />
      </div>
      <p className="mt-3 text-sm">Terima kasih, donasi ini membawa Anda ke tingkat berikutnya.</p>
    </div>
  );
}
