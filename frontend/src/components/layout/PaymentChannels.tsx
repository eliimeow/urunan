const PAYMENT_LOGOS = [
  { name: "QRIS", src: "/images/payment/qris.svg" },
  { name: "BCA", src: "/images/payment/bca.svg" },
  { name: "BNI", src: "/images/payment/bni.svg" },
  { name: "BRI", src: "/images/payment/bri.svg" },
  { name: "Mandiri", src: "/images/payment/mandiri.svg" },
  { name: "Permata", src: "/images/payment/permata.svg" },
  { name: "OVO", src: "/images/payment/ovo.svg" },
  { name: "DANA", src: "/images/payment/dana.svg" },
  { name: "Alfamart", src: "/images/payment/alfamart.svg" },
  { name: "Indomaret", src: "/images/payment/indomaret.svg" },
];

export function PaymentChannels() {
  return (
    <section className="border-t-4 border-border bg-warning py-10">
      <div className="mx-auto max-w-6xl px-4 text-center">
        <p className="font-heading tracking-wider uppercase">
          Pembayaran Aman via Midtrans
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
          {PAYMENT_LOGOS.map((item) => (
            <div
              key={item.name}
              className="flex h-11 items-center justify-center rounded-base border-2 border-border bg-secondary-background px-3 py-1.5 shadow-shadow"
            >
              <img src={item.src} alt={item.name} className="h-5 w-auto object-contain" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
