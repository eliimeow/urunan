import {
  Crown,
  Gem,
  HeartHandshake,
  Leaf,
  Medal,
  Sprout,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Hint } from "@/components/common/Hint";
import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Tier, TierKey } from "@/types";

/** Ikon dan warna tiap tier. Nama dan nominalnya dari backend/config/tiers.php. */
export const TIER_STYLES: Record<TierKey, { icon: LucideIcon; className: string }> = {
  amatir: { icon: Sprout, className: "bg-secondary-background" },
  junior: { icon: Leaf, className: "bg-background" },
  senior: { icon: Medal, className: "bg-main" },
  ahli: { icon: Star, className: "bg-info" },
  ternama: { icon: Trophy, className: "bg-accent" },
  terhormat: { icon: Crown, className: "bg-highlight" },
  sultan: { icon: Gem, className: "bg-warning" },
  // Tier tertinggi satu-satunya yang gelap, dengan ikon emas
  filantropi: { icon: HeartHandshake, className: "bg-foreground text-white [&>svg]:text-warning" },
};

export const tierHint = ({ level, min_amount }: Tier) =>
  `Tier ${level}: ${min_amount === 0 ? "awal perjalanan setiap donatur" : `total donasi mulai ${formatRupiah(min_amount)}`}`;

interface TierBadgeProps {
  tier: Tier;
  /** "sm" untuk di samping nama dalam daftar. */
  size?: "default" | "sm";
  className?: string;
}

export function TierBadge({ tier, size = "default", className }: TierBadgeProps) {
  const { icon: Icon, className: tone } = TIER_STYLES[tier.key];

  return (
    <Hint label={tierHint(tier)}>
      <span className={cn("inline-flex max-w-full align-middle", className)}>
        <Badge
          className={cn(
            "font-heading",
            // Di kolom sempit namanya turun baris, bukan melebarkan daftar
            size === "sm"
              ? "shrink px-1.5 py-0 text-left text-[0.6875rem] whitespace-normal [&>svg]:shrink-0"
              : "text-sm [&>svg]:size-4",
            tone
          )}
        >
          <Icon strokeWidth={2.5} aria-hidden="true" />
          {tier.name}
        </Badge>
      </span>
    </Hint>
  );
}
