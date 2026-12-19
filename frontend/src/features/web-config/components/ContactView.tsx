"use client";

import { EmptyNote } from "@/components/common/EmptyNote";
import { ContactArt, QuestionBubble } from "@/components/common/illustrations";
import { LoadError } from "@/components/common/LoadError";
import { Reveal } from "@/components/common/Reveal";
import { ListSkeleton } from "@/components/common/skeletons";
import { useLoad } from "@/hooks/useLoad";
import { cn } from "@/lib/utils";
import { getContact } from "../api";
import { contactItems, contactLinkProps, type ContactItem } from "../contact";
import { InfoPage } from "./InfoPage";

/** Isinya diatur admin di Konfigurasi Web. */
export function ContactView() {
  const { data, error, reload } = useLoad(getContact);
  const items = data && contactItems(data);

  return (
    <InfoPage
      title="Hubungi"
      highlight="Kami"
      description="Untuk pertanyaan seputar donasi, kampanye, atau akun Anda."
      art={<QuestionBubble className="w-40" />}
      tone="bg-info"
    >
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !items ? (
        <ListSkeleton rows={3} />
      ) : items.length === 0 ? (
        <EmptyNote>Kontak belum tersedia. Silakan kembali lagi nanti.</EmptyNote>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.label} className="min-w-0">
              <Reveal className="h-full">
                {item.href ? (
                  <a
                    {...contactLinkProps(item.href)}
                    className="group block h-full rounded-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden"
                  >
                    <ContactCard {...item} />
                  </a>
                ) : (
                  <ContactCard {...item} />
                )}
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </InfoPage>
  );
}

/** Efek hover hanya aktif di dalam tautan (`group`), jadi alamat dan jam layanan tidak terlihat bisa diklik. */
function ContactCard({ label, value, art, href }: ContactItem) {
  return (
    <div className="flex h-full items-center gap-4 rounded-base border-2 border-border bg-secondary-background p-5 shadow-shadow transition-all group-hover:translate-x-boxShadowX group-hover:translate-y-boxShadowY group-hover:shadow-none motion-reduce:transition-none">
      <ContactArt
        name={art}
        className="size-16 transition-transform duration-300 group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
      />
      <div className="min-w-0">
        <h2 className="text-lg">{label}</h2>
        <p className={cn("break-words whitespace-pre-line", href && "underline decoration-2 underline-offset-4")}>{value}</p>
      </div>
    </div>
  );
}
