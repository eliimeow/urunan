import Link from "next/link";
import { useState } from "react";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Audience = "donor" | "student";

const AUDIENCES: TabItem<Audience>[] = [
  { value: "donor", label: "Saya ingin berdonasi" },
  { value: "student", label: "Saya butuh bantuan" },
];

const STEPS: Record<Audience, { title: string; text: string }[]> = {
  donor: [
    { title: "Pilih kampanye", text: "Cari sesuai kategori, baca ceritanya, dan cek profil penggalang dananya." },
    { title: "Donasi mulai Rp5.000", text: "Masuk, isi nominal dan pesan dukungan, lalu bayar lewat Midtrans. Nama Anda bisa disembunyikan." },
    { title: "Ikuti kabarnya", text: "Lihat kabar terbaru di halaman kampanye dan semua donasi Anda di dashboard." },
  ],
  student: [
    { title: "Verifikasi diri", text: "Daftar sebagai mahasiswa, lalu kirim KTM dan foto selfie untuk diperiksa admin." },
    { title: "Ajukan kampanye", text: "Tulis cerita, target dana, dan tenggatnya, serta lampirkan bukti. Admin meninjau sebelum tayang." },
    { title: "Cairkan dana", text: "Ajukan pencairan ke rekening Anda setelah dana terkumpul, lalu bagikan kabar ke donatur." },
  ],
};

export function HowItWorks() {
  const [audience, setAudience] = useState<Audience>("donor");

  return (
    <section className="border-y-4 border-border bg-warning">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl">Cara kerja Urunan</h2>
          <Tabs items={AUDIENCES} value={audience} onChange={setAudience} />
        </div>

        <ol key={audience} className="mt-8 grid gap-6 animate-in duration-300 fade-in md:grid-cols-3">
          {STEPS[audience].map((step, i) => (
            <li key={step.title}>
              <Card className="h-full gap-3 px-5">
                <span className="flex size-10 items-center justify-center rounded-base border-2 border-border bg-main text-lg font-heading">
                  {i + 1}
                </span>
                <h3 className="text-lg">{step.title}</h3>
                <p className="text-sm leading-relaxed">{step.text}</p>
              </Card>
            </li>
          ))}
        </ol>

        <div className="mt-8">
          {audience === "donor" ? (
            <a href="#kampanye" className={buttonVariants({ variant: "neutral", size: "lg" })}>
              Lihat Kampanye
            </a>
          ) : (
            <Link href="/dashboard" className={buttonVariants({ variant: "neutral", size: "lg" })}>
              Ajukan Kampanye
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
