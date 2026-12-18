import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";

export function CampaignNotFound({ title = "Kampanye tidak ditemukan" }: { title?: string }) {
  return (
    <Reveal className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-2xl">{title}</h1>
      <Link href="/" className="mt-4 inline-block text-sm text-link">
        &larr; Kembali ke beranda
      </Link>
    </Reveal>
  );
}
