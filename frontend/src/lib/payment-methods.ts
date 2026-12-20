/** Metode pembayaran donasi. `id` harus sama dengan `payment_methods` di backend/config/midtrans.php. */
export const PAYMENT_CATEGORIES = [
  {
    id: "qris",
    label: "QRIS",
    description: "Pindai dari aplikasi bank atau e-wallet",
    methods: [{ id: "qris", name: "QRIS", logo: "/images/payment/qris/qris.svg" }],
  },
  {
    id: "ewallet",
    label: "E-Wallet",
    description: "Bayar dari saldo aplikasi",
    methods: [
      { id: "ovo", name: "OVO", logo: "/images/payment/e-wallet/ovo.svg" },
      { id: "dana", name: "DANA", logo: "/images/payment/e-wallet/dana.svg" },
      { id: "shopeepay", name: "ShopeePay", logo: "/images/payment/e-wallet/shopeepay.svg" },
      { id: "isaku", name: "i.saku", logo: "/images/payment/e-wallet/isaku.svg" },
    ],
  },
  {
    id: "va",
    label: "Virtual Account",
    description: "Transfer dari m-banking atau ATM",
    methods: [
      { id: "bca", name: "BCA", logo: "/images/payment/bank/bca.svg" },
      { id: "bni", name: "BNI", logo: "/images/payment/bank/bni.svg" },
      { id: "bri", name: "BRI", logo: "/images/payment/bank/bri.svg" },
      { id: "mandiri", name: "Mandiri", logo: "/images/payment/bank/mandiri.svg" },
      { id: "bsi", name: "BSI", logo: "/images/payment/bank/bsi.svg" },
      { id: "cimb", name: "CIMB Niaga", logo: "/images/payment/bank/cimb.svg" },
      { id: "permata", name: "Permata", logo: "/images/payment/bank/permata.svg" },
      { id: "danamon", name: "Danamon", logo: "/images/payment/bank/danamon.svg" },
      { id: "seabank", name: "SeaBank", logo: "/images/payment/bank/seabank.svg" },
      { id: "saqu", name: "Bank Saqu", logo: "/images/payment/bank/saqu.svg" },
    ],
  },
  {
    id: "card",
    label: "Kartu Kredit/Debit",
    description: "Dengan verifikasi OTP dari bank",
    methods: [
      { id: "visa", name: "Visa", logo: "/images/payment/card/visa.svg" },
      { id: "mastercard", name: "Mastercard", logo: "/images/payment/card/mastercard.svg" },
      { id: "jcb", name: "JCB", logo: "/images/payment/card/jcb.svg" },
    ],
  },
  {
    id: "store",
    label: "Minimarket",
    description: "Bayar tunai di kasir",
    methods: [
      { id: "alfamart", name: "Alfamart", logo: "/images/payment/minimarket/alfamart.svg" },
      { id: "indomaret", name: "Indomaret", logo: "/images/payment/minimarket/indomaret.svg" },
    ],
  },
] as const;

export type PaymentCategory = (typeof PAYMENT_CATEGORIES)[number];
export type PaymentMethod = PaymentCategory["methods"][number];

export const PAYMENT_METHODS: PaymentMethod[] = PAYMENT_CATEGORIES.flatMap((category): readonly PaymentMethod[] => category.methods);
