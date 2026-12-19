import type { ContactArtName } from "@/components/common/illustrations";
import type { Contact } from "@/types";

export interface ContactItem {
  label: string;
  value: string;
  art: ContactArtName;
  /** Kosong untuk info yang tidak bisa diklik. */
  href?: string;
}

/** Kontak yang terisi, siap ditampilkan di footer dan halaman Kontak. */
export function contactItems({ email, whatsapp, instagram, address, hours }: Contact): ContactItem[] {
  const items: ContactItem[] = [];
  if (email) items.push({ label: "Email", value: email, art: "email", href: `mailto:${email}` });
  if (whatsapp) {
    items.push({ label: "WhatsApp", value: `+${whatsapp}`, art: "whatsapp", href: `https://wa.me/${whatsapp}` });
  }
  if (instagram) {
    items.push({ label: "Instagram", value: `@${instagram}`, art: "instagram", href: `https://www.instagram.com/${instagram}` });
  }
  if (address) items.push({ label: "Alamat", value: address, art: "address" });
  if (hours) items.push({ label: "Jam layanan", value: hours, art: "hours" });
  return items;
}

/** Situs luar dibuka di tab baru, sedangkan mailto langsung membuka aplikasi email. */
export const contactLinkProps = (href: string) =>
  href.startsWith("https://") ? { href, target: "_blank", rel: "noopener noreferrer" } : { href };

/** Nomor lokal (0812...) diubah ke kode negara, dan spasi atau tanda baca dibuang. */
export function normalizeWhatsapp(value: string): string {
  return value.replace(/[\s()+.-]/g, "").replace(/^0/, "62");
}
