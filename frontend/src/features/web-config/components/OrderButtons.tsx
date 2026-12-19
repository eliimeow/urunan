import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export function moved<T>(items: T[], from: number, to: number): T[] {
  const result = [...items];
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}

interface OrderButtonsProps {
  /** Nama item untuk pembaca layar. */
  name: string;
  index: number;
  count: number;
  disabled: boolean;
  onMove: (to: number) => void;
}

/** Tombol naik/turun untuk mengurutkan daftar lewat keyboard dan layar sentuh. */
export function OrderButtons({ name, index, count, disabled, onMove }: OrderButtonsProps) {
  return (
    <>
      <Button
        variant="neutral"
        size="icon-xs"
        aria-label={`Naikkan ${name}`}
        disabled={disabled || index === 0}
        onClick={() => onMove(index - 1)}
      >
        <ArrowUp />
      </Button>
      <Button
        variant="neutral"
        size="icon-xs"
        aria-label={`Turunkan ${name}`}
        disabled={disabled || index === count - 1}
        onClick={() => onMove(index + 1)}
      >
        <ArrowDown />
      </Button>
    </>
  );
}
