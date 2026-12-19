import type { LucideIcon } from "lucide-react";
import { Reveal } from "@/components/common/Reveal";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Warna latar; tiap kartu memakai warna berbeda agar mudah dibedakan sekilas. */
  className: string;
}

/** Kartu satu angka ringkasan di dashboard. */
export function StatCard({ label, value, icon: Icon, className }: StatCardProps) {
  return (
    <Reveal from="scale" className="grid min-w-0 grid-cols-1">
      <Card size="sm" className={cn("flex-row items-center justify-between gap-3 px-4", className)}>
        <div className="min-w-0">
          <p className="text-sm">{label}</p>
          <p className="text-xl font-heading break-words">{value}</p>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-base border-2 border-border bg-background max-[359px]:hidden">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </Card>
    </Reveal>
  );
}
