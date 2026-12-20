import { PAYMENT_CATEGORIES, type PaymentCategory, type PaymentMethod } from "@/lib/payment-methods";
import type { PaymentInstruction } from "@/types";

/** Untuk metode yang tidak punya kode bayar. */
const hostedSteps = ({ name }: PaymentMethod) => [
  "Tekan tombol di atas untuk membuka halaman pembayaran Midtrans.",
  `Selesaikan pembayaran dengan ${name}.`,
  "Kembali ke halaman ini untuk melihat statusnya.",
];

const GUIDES: Record<PaymentCategory["id"], (method: PaymentMethod) => string[]> = {
  qris: () => [
    "Buka aplikasi bank atau e-wallet yang mendukung QRIS.",
    "Pindai kode QR di atas. Di ponsel yang sama, simpan gambarnya lalu unggah dari galeri.",
    "Periksa nominalnya, lalu konfirmasi pembayaran.",
  ],
  // Hanya i.saku; e-wallet lain dibayar di halaman Midtrans
  ewallet: ({ name }) => [
    `Salin kode pembayaran di atas, lalu buka aplikasi ${name}.`,
    "Masukkan kodenya sebagai pembayaran Indomaret.",
    "Periksa nominalnya, lalu konfirmasi pembayaran.",
  ],
  va: ({ id, name }) =>
    id === "mandiri"
      ? [
          "Buka Livin' by Mandiri atau ATM Mandiri, lalu pilih menu Bayar dan Multipayment.",
          "Masukkan kode perusahaan, lalu kode bayar di atas.",
          "Periksa nominalnya, lalu konfirmasi pembayaran.",
        ]
      : [
          `Buka m-banking ${name}, lalu pilih menu Virtual Account.`,
          "Masukkan nomor virtual account di atas.",
          "Periksa nominalnya, lalu konfirmasi pembayaran.",
        ],
  card: ({ name }) => [
    "Tekan tombol di atas untuk membuka halaman pembayaran Midtrans.",
    `Isi data kartu ${name} Anda, lalu masukkan OTP dari bank.`,
    "Kembali ke halaman ini untuk melihat statusnya.",
  ],
  store: ({ name }) => [
    `Datang ke kasir ${name} terdekat.`,
    "Tunjukkan kode pembayaran di atas, lalu bayar sesuai nominalnya.",
    "Simpan struknya sebagai bukti pembayaran.",
  ],
};

/** Metode beserta nama kodenya dan langkah membayarnya. */
export function paymentGuide({ method: id, code, qr_url }: PaymentInstruction) {
  for (const category of PAYMENT_CATEGORIES) {
    const method = category.methods.find((item) => item.id === id);
    if (method) {
      const codeLabel = id === "mandiri" ? "Kode bayar" : category.id === "va" ? "Nomor virtual account" : "Kode pembayaran";
      return { method, codeLabel, steps: code || qr_url || category.id === "card" ? GUIDES[category.id](method) : hostedSteps(method) };
    }
  }
  return null;
}
