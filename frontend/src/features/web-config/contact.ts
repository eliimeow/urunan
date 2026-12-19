import { AtSign, Clock, Mail, MapPin, MessageCircle, type LucideIcon } from "lucide-react";
import type { Contact } from "@/types";

interface ContactItem {
  label: string;
  value: string;
  icon: LucideIcon;
  /** Kosong untuk info yang tidak bisa diklik. */
  href?: string;
}

/** Kontak yang terisi, siap ditampilkan di footer dan halaman Kontak. */
export function contactItems({ email, whatsapp, instagram, address, hours }: Contact): ContactItem[] {
  const items: ContactItem[] = [];
  if (email) items.push({ label: "Email", value: email, icon: Mail, href: `mailto:${email}` });
  if (whatsapp) {
    items.push({ label: "WhatsApp", value: `+${whatsapp}`, icon: MessageCircle, href: `https://wa.me/${whatsapp}` });
  }
  if (instagram) {
    items.push({ label: "Instagram", value: `@${instagram}`, icon: AtSign, href: `https://www.instagram.com/${instagram}` });
  }
  if (address) items.push({ label: "Alamat", value: address, icon: MapPin });
  if (hours) items.push({ label: "Jam layanan", value: hours, icon: Clock });
  return items;
}

/** Situs luar dibuka di tab baru, sedangkan mailto langsung membuka aplikasi email. */
export const contactLinkProps = (href: string) =>
  href.startsWith("https://") ? { href, target: "_blank", rel: "noopener noreferrer" } : { href };

/** Nomor lokal (0812...) diubah ke kode negara, dan spasi atau tanda baca dibuang. */
export function normalizeWhatsapp(value: string): string {
  return value.replace(/[\s()+.-]/g, "").replace(/^0/, "62");
}
