import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { QuestionBubble } from "@/components/common/illustrations";
import type { Faq } from "@/types";

/** Isinya diatur admin di Konfigurasi Web. */
export function FaqSection({ faqs }: { faqs: Faq[] }) {
  if (faqs.length === 0) return null;

  return (
    <section className="border-t-4 border-border bg-secondary-background">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 lg:grid-cols-[1fr_2fr]">
        <div>
          <Reveal as="h2" from="left" className="text-3xl text-balance">
            Pertanyaan yang sering diajukan
          </Reveal>
          <Reveal from="left" className="mt-8 hidden w-48 -rotate-3 lg:block">
            <QuestionBubble scene />
          </Reveal>
          <Reveal as="p" from="left" className="mt-4 lg:mt-8">
            Belum terjawab?{" "}
            <Link href="/contact" className="text-link">
              Hubungi kami
            </Link>
          </Reveal>
        </div>
        <Accordion className="space-y-4">
          {faqs.map((faq) => (
            <Reveal key={faq.question} from="right">
              <AccordionItem value={faq.question}>
                {/* ring-inset: item memotong isi yang keluar, termasuk penanda fokus */}
                <AccordionTrigger className="gap-4 bg-main/35 hover:bg-main/75 dark:not-data-panel-open:hover:bg-main/50 focus-visible:ring-inset data-panel-open:bg-main">{faq.question}</AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed">{faq.answer}</AccordionContent>
              </AccordionItem>
            </Reveal>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
