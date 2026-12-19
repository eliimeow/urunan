import { Reveal } from "@/components/common/Reveal";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { QuestionBubble } from "@/components/common/illustrations";

const FAQS = [
  {
    question: "Bagaimana saya tahu kampanyenya asli?",
    answer:
      "Penggalang dana harus mengirim KTM dan foto selfie yang diperiksa admin, dan setiap kampanye ditinjau sebelum tayang. Jika ada yang mencurigakan, gunakan tombol laporkan di halaman kampanye.",
  },
  {
    question: "Apakah saya harus punya akun untuk berdonasi?",
    answer:
      "Ya. Anda bisa mendaftar dengan email atau masuk dengan Google. Akun dipakai untuk mencatat riwayat dan status donasi Anda.",
  },
  {
    question: "Bisakah berdonasi tanpa menampilkan nama?",
    answer:
      "Bisa. Pilih donasi anonim saat mengisi nominal. Di halaman publik nama Anda tampil sebagai “Hamba Allah” dan tidak masuk leaderboard.",
  },
  {
    question: "Berapa lama batas waktu pembayarannya?",
    answer:
      "24 jam sejak donasi dibuat. Setelah itu tagihannya kedaluwarsa dan Anda bisa membuat donasi baru.",
  },
  {
    question: "Bagaimana dana sampai ke mahasiswa?",
    answer:
      "Mahasiswa mengajukan pencairan dari dana yang sudah terkumpul. Admin memeriksanya sebelum dana dikirim ke rekening di profil mahasiswa tersebut.",
  },
];

export function FaqSection() {
  return (
    <section className="border-t-4 border-border bg-secondary-background">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 lg:grid-cols-[1fr_2fr]">
        <div>
          <Reveal as="h2" from="left" className="text-3xl text-balance">
            Pertanyaan yang sering diajukan
          </Reveal>
          <Reveal from="left" className="mt-8 hidden w-44 -rotate-3 lg:block">
            <QuestionBubble />
          </Reveal>
        </div>
        <Accordion className="space-y-4">
          {FAQS.map((faq) => (
            <Reveal key={faq.question} from="right">
              <AccordionItem value={faq.question}>
                {/* ring-inset: item memotong isi yang keluar, termasuk penanda fokus */}
                <AccordionTrigger className="gap-4 focus-visible:ring-inset">{faq.question}</AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed">{faq.answer}</AccordionContent>
              </AccordionItem>
            </Reveal>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
