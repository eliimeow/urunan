import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ConfirmDialogHost } from "@/components/common/ConfirmDialog";
import { CustomCursor } from "@/components/common/CustomCursor";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { AnnouncementBar } from "@/features/web-config/components/AnnouncementBar";
import { THEME_SCRIPT } from "@/lib/theme";

const headingFont = localFont({
  src: "./fonts/BricolageGrotesque.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
});
const baseFont = localFont({
  src: "./fonts/PlusJakartaSans.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
});

export const metadata: Metadata = {
  title: "Urunan — Crowdfunding Khusus Mahasiswa",
  description:
    "Platform gotong royong mahasiswa untuk kebutuhan mendesak: makanan, pengobatan, dan kondisi darurat lainnya.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: data-theme dipasang skrip di bawah sebelum React berjalan
    <html lang="id" className={`${headingFont.variable} ${baseFont.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <AuthProvider>
          <TooltipProvider delay={200}>
            <AnnouncementBar />
            <Navbar />
            {/* overflow-x-clip: elemen yang masuk dari kanan tidak memunculkan gulir horizontal */}
            <main className="min-h-[calc(100vh-140px)] overflow-x-clip">{children}</main>
            <Footer />
          </TooltipProvider>
          <ConfirmDialogHost />
          <Toaster />
          <CustomCursor />
        </AuthProvider>
      </body>
    </html>
  );
}
