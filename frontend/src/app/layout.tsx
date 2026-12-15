import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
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
    <html lang="id">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-slate-50 text-slate-900 antialiased`}>
        <AuthProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-140px)]">{children}</main>
          <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
            <div className="mx-auto max-w-6xl px-4">
              <p className="font-semibold text-slate-700">Urunan — Platform Crowdfunding Mahasiswa</p>
              <p className="mt-1">
                Transparan, terverifikasi KTM, dan terintegrasi pembayaran aman melalui Midtrans.
              </p>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
