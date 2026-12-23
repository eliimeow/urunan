import { Check, CreditCard, Landmark, QrCode, Store, Wallet, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PAYMENT_CATEGORIES, type PaymentCategory, type PaymentMethod } from "@/lib/payment-methods";
import { cn } from "@/lib/utils";

const CATEGORY_STYLES: Record<PaymentCategory["id"], { icon: LucideIcon; className: string }> = {
  qris: { icon: QrCode, className: "bg-warning" },
  ewallet: { icon: Wallet, className: "bg-highlight" },
  va: { icon: Landmark, className: "bg-info" },
  card: { icon: CreditCard, className: "bg-main" },
  store: { icon: Store, className: "bg-accent" },
};

interface PaymentMethodPickerProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
}

/** Tiap kategori dibuka seperti dropdown, satu per satu, dimulai dari kategori yang sedang dipilih. */
export function PaymentMethodPicker({ value, onChange }: PaymentMethodPickerProps) {
  const [open, setOpen] = useState<unknown[]>(() =>
    PAYMENT_CATEGORIES.filter(({ methods }) => methods.some((method) => method.id === value.id)).map(({ id }) => id)
  );

  return (
    <Accordion value={open} onValueChange={setOpen} className="space-y-3">
      {PAYMENT_CATEGORIES.map(({ id, label, description, methods }) => {
        const { icon: Icon, className } = CATEGORY_STYLES[id];
        const selected = methods.find((method) => method.id === value.id);

        return (
          <AccordionItem key={id} value={id}>
            <AccordionTrigger className={cn("gap-3 p-3 focus-visible:ring-inset", className)}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-base border-2 border-border bg-secondary-background">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block">{label}</span>
                <span className="mt-0.5 flex items-center gap-1 text-xs font-base">
                  {selected && <Check className="size-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />}
                  {selected ? `${selected.name} dipilih` : description}
                </span>
              </span>
              <span aria-hidden="true" className="hidden max-w-56 flex-wrap justify-end gap-1 sm:flex">
                {methods.map((method) => (
                  <span key={method.id} className="theme-light flex h-6 items-center rounded-base border-2 border-border bg-secondary-background px-1.5">
                    <img src={method.logo} alt="" className="h-3 w-auto" />
                  </span>
                ))}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <fieldset className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <legend className="sr-only">{label}</legend>
                {methods.map((method) => (
                  <label
                    key={method.id}
                    className="theme-light relative flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 rounded-base border-2 border-border bg-secondary-background p-3 text-center text-xs font-heading transition-[background-color,box-shadow] hover:bg-background has-checked:bg-background has-checked:shadow-shadow has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2"
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={method.id}
                      checked={method.id === value.id}
                      onChange={() => onChange(method)}
                      className="peer sr-only"
                    />
                    <img src={method.logo} alt="" className="h-6 w-auto max-w-full" />
                    {method.name}
                    <span
                      aria-hidden="true"
                      className="absolute -top-2 -right-2 hidden size-6 items-center justify-center rounded-full border-2 border-border bg-main peer-checked:flex"
                    >
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                  </label>
                ))}
              </fieldset>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
