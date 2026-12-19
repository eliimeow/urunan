import { Sparkle, Squiggle, Starburst } from "@/components/common/Decor";
import { Reveal } from "@/components/common/Reveal";

export function Footer() {
  return (
    <footer className="relative overflow-clip border-t-4 border-border bg-secondary-background py-8 text-center text-sm">
      <Squiggle className="absolute top-1/2 left-10 hidden h-5 w-32 -translate-y-1/2 text-highlight lg:block" />
      <div className="absolute top-1/2 right-10 hidden -translate-y-1/2 items-center gap-3 lg:flex">
        <Sparkle className="size-7 text-main" />
        <Starburst className="size-12 text-warning" />
      </div>
      <Reveal className="mx-auto flex max-w-6xl flex-col items-center px-4">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-base border-2 border-border bg-main font-heading">
            U
          </span>
          <p className="font-heading">Urunan — Platform Crowdfunding Mahasiswa</p>
        </div>
        <p className="mt-3">
          Transparan, terverifikasi KTM, dan terintegrasi pembayaran aman melalui Midtrans.
        </p>
      </Reveal>
    </footer>
  );
}
