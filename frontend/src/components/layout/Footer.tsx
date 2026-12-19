import Link from "next/link";
import { Sparkle, Squiggle, Starburst } from "@/components/common/Decor";
import { Reveal } from "@/components/common/Reveal";
import { FooterContact } from "@/features/web-config/components/FooterContact";

const LINKS = [
  { href: "/terms", label: "Syarat & Ketentuan" },
  { href: "/contact", label: "Kontak" },
];

export function Footer() {
  return (
    <footer className="relative overflow-clip border-t-4 border-border bg-secondary-background py-3 text-center text-sm">
      <Squiggle className="absolute top-1/2 left-10 hidden h-5 w-32 -translate-y-1/2 text-highlight lg:block" />
      <div className="absolute top-1/2 right-10 hidden -translate-y-1/2 items-center gap-3 lg:flex">
        <Sparkle className="size-7 text-main" />
        <Starburst className="size-12 text-warning" />
      </div>
      <Reveal className="px-4 lg:px-48">
        {/* Menyatu dalam satu baris selama lebarnya cukup, supaya footer tetap pendek */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main font-heading">
              U
            </span>
            <p className="font-heading">Urunan — Platform Crowdfunding Mahasiswa</p>
          </div>
          <p className="text-xs">Transparan, terverifikasi KTM, dan terintegrasi pembayaran aman melalui Midtrans.</p>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-6">
          <FooterContact />
          <nav aria-label="Informasi" className="flex flex-wrap justify-center gap-x-6">
            {LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className="py-1 font-heading underline decoration-2 underline-offset-4">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </Reveal>
    </footer>
  );
}
