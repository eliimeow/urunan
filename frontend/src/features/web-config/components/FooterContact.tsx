"use client";

import { useLoad } from "@/hooks/useLoad";
import { getContact } from "../api";
import { contactItems, contactLinkProps } from "../contact";

/** Kontak ringkas di footer. Tidak tampil bila kosong atau gagal dimuat; halaman Kontak yang menjelaskannya. */
export function FooterContact() {
  const { data } = useLoad(getContact);
  const items = data ? contactItems(data) : [];
  if (items.length === 0) return null;

  return (
    <ul aria-label="Kontak" className="mt-4 flex max-w-2xl flex-wrap justify-center gap-x-6 gap-y-2">
      {items.map(({ label, value, icon: Icon, href }) => (
        <li key={label} className="flex min-w-0 items-start gap-2 text-left">
          <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">{label}:</span>
          {href ? (
            <a {...contactLinkProps(href)} className="min-w-0 break-words underline-offset-4 hover:underline">
              {value}
            </a>
          ) : (
            <span className="min-w-0 break-words whitespace-pre-line">{value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
