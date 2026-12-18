import { BadgeCheck, FileSearch, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { SpotlightCarousel } from "./SpotlightCarousel";

const TRUST_POINTS = [
  { icon: BadgeCheck, label: "Mahasiswa terverifikasi KTM" },
  { icon: FileSearch, label: "Kampanye ditinjau admin" },
  { icon: LockKeyhole, label: "Pembayaran lewat Midtrans" },
];

export function HeroSection({ spotlight, loading }: { spotlight: Campaign[]; loading: boolean }) {
  const showSpotlight = loading || spotlight.length > 0;

  return (
    <section className="border-b-4 border-border bg-main bg-grid">
      <div
        className={cn(
          "mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:py-16",
          showSpotlight && "lg:grid-cols-[1.15fr_1fr]"
        )}
      >
        <div className="min-w-0">
          <Reveal from="above" step={0}>
            <Badge className="bg-warning text-sm">Gotong Royong Mahasiswa Indonesia</Badge>
          </Reveal>
          <Reveal as="h1" from="left" step={1} className="mt-4 text-4xl tracking-tight text-balance md:text-6xl">
            Bantu Mahasiswa Bertahan &amp; Terus Kuliah
          </Reveal>
          <Reveal as="p" from="left" step={3} className="mt-5 max-w-xl text-base leading-relaxed md:text-lg">
            Uang makan yang habis, biaya berobat, sampai UKT yang belum lunas. Pilih mahasiswa yang
            ingin Anda bantu, lalu ikuti kabar dan perkembangan dananya.
          </Reveal>
          <Reveal from="below" step={5} className="mt-7 flex flex-wrap gap-4">
            <a href="#kampanye" className={cn(buttonVariants({ size: "lg" }), "bg-warning")}>
              Mulai Berdonasi
            </a>
            <Link href="/dashboard" className={buttonVariants({ variant: "neutral", size: "lg" })}>
              Galang Dana
            </Link>
          </Reveal>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {TRUST_POINTS.map(({ icon: Icon, label }, i) => (
              <Reveal as="li" key={label} from="below" step={7 + i} className="flex items-center gap-1.5">
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
              </Reveal>
            ))}
          </ul>
        </div>

        {showSpotlight && (
          <Reveal from="right" step={3} className="min-w-0">
            <SpotlightCarousel campaigns={spotlight} />
          </Reveal>
        )}
      </div>
    </section>
  );
}
