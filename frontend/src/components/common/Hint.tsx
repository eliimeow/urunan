import type { ReactElement, ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface HintProps {
  label: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  /** Elemen pemicu; harus menerima ref, misalnya Button, Link, atau tag HTML. */
  children: ReactElement;
}

/** Tooltip untuk satu elemen. */
export function Hint({ label, side, children }: HintProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side} className="max-w-64 text-center shadow-shadow">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
