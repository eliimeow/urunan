"use client";

import Link from "next/link";
import { ReviewArt } from "@/components/common/illustrations";
import { LoadError } from "@/components/common/LoadError";
import { Reveal } from "@/components/common/Reveal";
import { ListSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { useLoad } from "@/hooks/useLoad";
import { formatDate } from "@/lib/format";
import { getTerms } from "../api";
import { InfoPage } from "./InfoPage";

/** Isinya diatur admin di Konfigurasi Web dan tidak pernah kosong. */
export function TermsView() {
  const { data, error, reload } = useLoad(getTerms);

  return (
    <InfoPage
      title="Syarat &"
      highlight="Ketentuan"
      description={
        data?.updated_at ? `Terakhir diperbarui ${formatDate(data.updated_at)}.` : "Aturan memakai Urunan bagi donatur dan penggalang dana."
      }
      art={<ReviewArt className="w-40" />}
      tone="bg-accent"
    >
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <ListSkeleton />
      ) : (
        <Reveal>
          <Card>
            <CardContent>
              <ol className="space-y-8">
                {data.terms.map(({ title, body }, i) => (
                  <li key={title} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main font-heading"
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-xl break-words">{title}</h2>
                      <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-8 border-t-2 border-border pt-5 text-sm">
                Ada yang belum jelas?{" "}
                <Link href="/contact" className="font-heading underline decoration-2 underline-offset-4">
                  Hubungi kami
                </Link>
              </p>
            </CardContent>
          </Card>
        </Reveal>
      )}
    </InfoPage>
  );
}
