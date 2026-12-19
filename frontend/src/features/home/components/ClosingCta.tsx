import Link from "next/link";
import { Blob, Sparkle } from "@/components/common/Decor";
import { Reveal } from "@/components/common/Reveal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DonationJar } from "@/components/common/illustrations";

/** Ajakan penutup setelah semua informasi dibaca. */
export function ClosingCta() {
  return (
    // overflow-clip, bukan hidden: hidden menjadi wadah gulir dan mematikan decor-parallax
    <section className="relative overflow-clip border-t-4 border-border bg-highlight">
      <div className="absolute -bottom-28 -left-44 hidden decor-parallax min-[1400px]:block">
        <Blob className="size-80 text-accent" />
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:grid-cols-[1.5fr_1fr] md:py-20">
        <div className="min-w-0">
          <Reveal as="h2" from="left" className="text-4xl tracking-tight text-balance lg:text-5xl">
            Mulai dari Rp5.000, bantu satu mahasiswa hari ini
          </Reveal>
          <Reveal as="p" from="left" className="mt-5 max-w-xl leading-relaxed md:text-lg">
            Pilih kampanyenya, bayar lewat Midtrans, lalu ikuti kabarnya. Sedang kesulitan biaya
            kuliah? Ajukan kampanye Anda sendiri.
          </Reveal>
          <Reveal from="below" className="mt-8 flex flex-wrap gap-4">
            <a href="#kampanye" className={cn(buttonVariants({ size: "lg" }), "h-13 text-base")}>
              Mulai Berdonasi
            </a>
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ variant: "neutral", size: "lg" }), "h-13 text-base")}
            >
              Galang Dana
            </Link>
          </Reveal>
        </div>

        <Reveal from="scale" className="relative mx-auto w-44 md:w-60">
          <DonationJar />
          <Sparkle className="absolute -bottom-4 -left-14 hidden size-12 decor-twinkle text-secondary-background md:block" />
        </Reveal>
      </div>
    </section>
  );
}
