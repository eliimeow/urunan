import type { Metadata } from "next";
import { ContactView } from "@/features/web-config/components/ContactView";

export const metadata: Metadata = {
  title: "Kontak — Urunan",
  description: "Cara menghubungi tim Urunan.",
};

export default function ContactPage() {
  return <ContactView />;
}
