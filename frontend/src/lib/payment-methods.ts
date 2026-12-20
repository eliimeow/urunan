/** Metode pembayaran donasi. `id` harus sama dengan `payment_methods` di backend/config/midtrans.php. */
export const PAYMENT_CATEGORIES = [
  {
    id: "qris",
    label: "QRIS",
    description: "Pindai dari aplikasi bank atau e-wallet",
    methods: [{ id: "qris", name: "QRIS", logo: "/images/payment/qris.svg" }],
  },
  {
    id: "ewallet",
    label: "E-Wallet",
    description: "Bayar dari saldo aplikasi",
    methods: [
      { id: "ovo", name: "OVO", logo: "/images/payment/ovo.svg" },
      { id: "dana", name: "DANA", logo: "/images/payment/dana.svg" },
    ],
  },
  {
    id: "va",
    label: "Virtual Account",
    description: "Transfer dari m-banking atau ATM",
    methods: [
      { id: "bca", name: "BCA", logo: "/images/payment/bca.svg" },
      { id: "bni", name: "BNI", logo: "/images/payment/bni.svg" },
      { id: "bri", name: "BRI", logo: "/images/payment/bri.svg" },
      { id: "mandiri", name: "Mandiri", logo: "/images/payment/mandiri.svg" },
      { id: "permata", name: "Permata", logo: "/images/payment/permata.svg" },
    ],
  },
  {
    id: "store",
    label: "Minimarket",
    description: "Bayar tunai di kasir",
    methods: [
      { id: "alfamart", name: "Alfamart", logo: "/images/payment/alfamart.svg" },
      { id: "indomaret", name: "Indomaret", logo: "/images/payment/indomaret.svg" },
    ],
  },
] as const;

export type PaymentCategory = (typeof PAYMENT_CATEGORIES)[number];
export type PaymentMethod = PaymentCategory["methods"][number];

export const PAYMENT_METHODS: PaymentMethod[] = PAYMENT_CATEGORIES.flatMap((category): readonly PaymentMethod[] => category.methods);
