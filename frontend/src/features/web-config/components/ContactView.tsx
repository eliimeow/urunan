"use client";

import { EmptyNote } from "@/components/common/EmptyNote";
import { QuestionBubble } from "@/components/common/illustrations";
import { LoadError } from "@/components/common/LoadError";
import { Reveal } from "@/components/common/Reveal";
import { ListSkeleton } from "@/components/common/skeletons";
import { useLoad } from "@/hooks/useLoad";
import { getContact } from "../api";
import { contactItems, contactLinkProps } from "../contact";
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
          {items.map(({ label, value, icon: Icon, href }) => (
            <li key={label} className="min-w-0">
              <Reveal className="flex h-full items-start gap-4 rounded-base border-2 border-border bg-secondary-background p-5 shadow-shadow">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-base border-2 border-border bg-warning">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg">{label}</h2>
                  {href ? (
                    <a {...contactLinkProps(href)} className="break-words underline decoration-2 underline-offset-4">
                      {value}
                    </a>
                  ) : (
                    <p className="break-words whitespace-pre-line">{value}</p>
                  )}
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </InfoPage>
  );
}
