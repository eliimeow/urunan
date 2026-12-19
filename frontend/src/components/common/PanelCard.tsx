import type { ReactNode } from "react";
import { Reveal } from "@/components/common/Reveal";
import { Card, CardContent } from "@/components/ui/card";

interface PanelCardProps {
  title: string;
  className?: string;
  children: ReactNode;
}

/** Kartu berlatar garis kotak-kotak untuk daftar di panel admin dan dashboard. */
export function PanelCard({ title, className, children }: PanelCardProps) {
  return (
    <Reveal className={className}>
      <Card className="py-0">
        <CardContent className="rounded-base bg-grid py-(--card-spacing)">
          {/* key: judul beranimasi lagi saat isinya berganti */}
          <Reveal as="h2" key={title} from="left" className="mb-4 text-xl">
            {title}
          </Reveal>
          {children}
        </CardContent>
      </Card>
    </Reveal>
  );
}
