"use client";

import { Hint } from "@/components/common/Hint";
import { ContactArt } from "@/components/common/illustrations";
import { useLoad } from "@/hooks/useLoad";
import { getContact } from "../api";
import { contactItems, contactLinkProps } from "../contact";

/** Ikon kontak yang bisa diklik. Alamat dan jam layanan tidak punya tautan, jadi hanya ada di halaman Kontak. */
export function FooterContact() {
  const { data } = useLoad(getContact);
  const items = data ? contactItems(data) : [];
  if (!items.some(({ href }) => href)) return null;

  return (
    <ul aria-label="Kontak" className="mt-4 flex flex-wrap justify-center gap-2">
      {items.map(
        ({ label, value, art, href }) =>
          href && (
            <li key={label}>
              <Hint label={value}>
                <a
                  {...contactLinkProps(href)}
                  aria-label={`${label}: ${value}`}
                  className="group flex size-11 items-center justify-center rounded-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                >
                  <ContactArt
                    name={art}
                    className="size-8 transition-transform duration-300 group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
                  />
                </a>
              </Hint>
            </li>
          )
      )}
    </ul>
  );
}
