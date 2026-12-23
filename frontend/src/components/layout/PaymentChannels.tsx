import { Reveal } from "@/components/common/Reveal";
import { PAYMENT_METHODS } from "@/lib/payment-methods";

export function PaymentChannels() {
  return (
    <section className="border-t-4 border-border bg-warning py-10">
      <div className="mx-auto max-w-6xl px-4 text-center">
        <Reveal as="p" from="above" className="font-heading tracking-wider uppercase">
          Pembayaran Aman via Midtrans
        </Reveal>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
          {PAYMENT_METHODS.map((item) => (
            <Reveal
              key={item.id}
              from="scale"
              className="theme-light flex h-11 items-center justify-center rounded-base border-2 border-border bg-secondary-background px-3 py-1.5 shadow-shadow transition-[translate] duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <img src={item.logo} alt={item.name} className="h-5 w-auto object-contain" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
