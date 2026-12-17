import { CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Alert as BaseAlert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const TONES = {
  success: { className: "bg-main", icon: CircleCheck },
  info: { className: "bg-info", icon: Info },
  warning: { className: "bg-warning", icon: TriangleAlert },
  error: { className: "bg-danger", icon: TriangleAlert },
};

interface AlertProps {
  tone: keyof typeof TONES;
  title?: string;
  className?: string;
  children: ReactNode;
}

export function Alert({ tone, title, className, children }: AlertProps) {
  const { className: toneClass, icon: Icon } = TONES[tone];
  return (
    <BaseAlert className={cn("mt-4", toneClass, className)}>
      <Icon />
      {title && <AlertTitle>{title}</AlertTitle>}
      <AlertDescription>{children}</AlertDescription>
    </BaseAlert>
  );
}
