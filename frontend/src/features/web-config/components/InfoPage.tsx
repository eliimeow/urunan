import type { ReactNode } from "react";
import { Underlined } from "@/components/common/Decor";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { Reveal } from "@/components/common/Reveal";
import { cn } from "@/lib/utils";

interface InfoPageProps {
  title: string;
  /** Kata terakhir judul, yang digarisbawahi. */
  highlight: string;
  description: string;
  art: ReactNode;
  /** Warna kepala halaman, misalnya "bg-info". */
  tone: string;
  children: ReactNode;
}

/** Kerangka halaman informasi: kepala berwarna, lalu isi selebar teks. */
export function InfoPage({ title, highlight, description, art, tone, children }: InfoPageProps) {
  return (
    <div>
      <section className={cn("border-b-4 border-border", tone)}>
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-8 px-4 py-10">
          <div className="min-w-0">
            <Reveal as="h1" from="left" step={0} className="text-4xl tracking-tight md:text-5xl">
              {title} <Underlined className="text-warning">{highlight}</Underlined>
            </Reveal>
            <Reveal as="p" from="left" step={1} className="mt-8 text-sm">
              {description}
            </Reveal>
          </div>
          <Reveal from="right" step={2} className="hidden shrink-0 md:block">
            {art}
          </Reveal>
        </div>
      </section>

      <div className="relative isolate">
        <PageBackdrop />
        <div className="mx-auto max-w-4xl px-4 pt-10 pb-32">{children}</div>
      </div>
    </div>
  );
}
