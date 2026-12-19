import type { Metadata } from "next";
import { TermsView } from "@/features/web-config/components/TermsView";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan — Urunan",
  description: "Aturan memakai Urunan bagi donatur dan penggalang dana.",
};

export default function TermsPage() {
  return <TermsView />;
}
