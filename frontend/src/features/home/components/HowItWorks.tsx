import Link from "next/link";
import { useState } from "react";
import { Blob, Squiggle } from "@/components/common/Decor";
import { Reveal } from "@/components/common/Reveal";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { STEP_ART } from "@/components/common/illustrations";

type Audience = "donor" | "student";

const AUDIENCES: TabItem<Audience>[] = [
  { value: "donor", label: "Saya ingin berdonasi" },
  { value: "student", label: "Saya butuh bantuan" },
];

const STEPS: Record<Audience, { title: string; text: string; art: keyof typeof STEP_ART }[]> = {
  donor: [
    { title: "Pilih kampanye", text: "Cari sesuai kategori, baca ceritanya, dan cek profil penggalang dananya.", art: "search" },
    { title: "Donasi mulai Rp5.000", text: "Masuk, isi nominal dan pesan dukungan, lalu bayar lewat Midtrans. Nama Anda bisa disembunyikan.", art: "donate" },
    { title: "Ikuti kabarnya", text: "Lihat kabar terbaru di halaman kampanye dan semua donasi Anda di dashboard.", art: "news" },
  ],
  student: [
    { title: "Verifikasi diri", text: "Daftar sebagai mahasiswa, lalu kirim KTM dan foto selfie untuk diperiksa admin.", art: "verify" },
    { title: "Ajukan kampanye", text: "Tulis cerita, target dana, dan tenggatnya, serta lampirkan bukti. Admin meninjau sebelum tayang.", art: "propose" },
    { title: "Cairkan dana", text: "Ajukan pencairan ke rekening Anda setelah dana terkumpul, lalu bagikan kabar ke donatur.", art: "withdraw" },
  ],
};

/** Panah coretan tangan di sela dua langkah. */
function StepArrow() {
  return (
    <svg
      viewBox="0 0 40 30"
      aria-hidden="true"
      fill="none"
      stroke="var(--border)"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute top-1/2 left-full ml-3 hidden w-9 -translate-y-1/2 lg:block"
    >
      <path d="M2 20C10 6 24 5 36 15M26 17L37 16L34 5" />
    </svg>
  );
}

export function HowItWorks() {
  const [audience, setAudience] = useState<Audience>("donor");

  return (
    // overflow-clip, bukan hidden: hidden menjadi wadah gulir dan mematikan decor-parallax
    <section className="relative overflow-clip border-y-4 border-border bg-warning">
      <div className="absolute -right-24 -bottom-24 hidden decor-parallax lg:block">
        <Blob className="size-72 rotate-90 text-info" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Reveal as="h2" from="left" className="text-3xl">
            Cara kerja Urunan
          </Reveal>
          <Reveal from="right">
            <Tabs items={AUDIENCES} value={audience} onChange={setAudience} />
          </Reveal>
        </div>

        {/* key: langkah muncul berurutan lagi setiap berganti tab */}
        <ol key={audience} className="mt-8 grid gap-6 md:grid-cols-3 lg:gap-14">
          {STEPS[audience].map((step, i) => (
            <Reveal as="li" key={step.title} from="below" className="relative">
              <Card className="group h-full gap-3 px-5">
                <div className="mb-1 flex items-start justify-between">
                  <span className="flex size-10 items-center justify-center rounded-base border-2 border-border bg-main text-lg font-heading transition-transform group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none">
                    {i + 1}
                  </span>
                  {STEP_ART[step.art]}
                </div>
                <h3 className="text-lg">{step.title}</h3>
                <p className="text-sm leading-relaxed">{step.text}</p>
              </Card>
              {i < STEPS[audience].length - 1 && <StepArrow />}
            </Reveal>
          ))}
        </ol>

        <Reveal from="left" className="mt-8 flex items-center gap-8">
          {audience === "donor" ? (
            <a href="#kampanye" className={buttonVariants({ variant: "neutral", size: "lg" })}>
              Lihat Kampanye
            </a>
          ) : (
            <Link href="/dashboard" className={buttonVariants({ variant: "neutral", size: "lg" })}>
              Ajukan Kampanye
            </Link>
          )}
          <Squiggle className="hidden h-5 w-36 text-secondary-background sm:block" />
        </Reveal>
      </div>
    </section>
  );
}
