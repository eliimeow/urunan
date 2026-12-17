import { CircleCheck, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Alert as BaseAlert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const TONES = {
  success: { className: "bg-main", icon: CircleCheck },
  error: { className: "bg-danger", icon: TriangleAlert },
};

interface AlertProps {
  tone: keyof typeof TONES;
  className?: string;
  children: ReactNode;
}

export function Alert({ tone, className, children }: AlertProps) {
  const { className: toneClass, icon: Icon } = TONES[tone];
  return (
    <BaseAlert className={cn("mt-4", toneClass, className)}>
      <Icon />
      <AlertDescription>{children}</AlertDescription>
    </BaseAlert>
  );
}
