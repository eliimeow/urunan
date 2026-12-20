import Link from "next/link";
import { STEP_ART } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";
import { buttonVariants } from "@/components/ui/button";

export function CampaignNotFound({ title = "Kampanye tidak ditemukan" }: { title?: string }) {
  return (
    <Reveal className="group mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center">
      {STEP_ART.search}
      <h1 className="mt-5 text-3xl">{title}</h1>
      <p className="mt-2">Tautannya mungkin salah, atau sudah tidak ditampilkan.</p>
      <Link href="/#kampanye" className={buttonVariants({ size: "lg", className: "mt-6" })}>
        Lihat Kampanye Lain
      </Link>
    </Reveal>
  );
}
