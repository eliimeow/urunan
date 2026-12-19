import * as React from "react"

import { cn } from "@/lib/utils"

interface MarqueeProps<T> extends Omit<React.ComponentProps<"div">, "children"> {
  items: T[]
  renderItem: (item: T, index: number) => React.ReactNode
  /** Daftar yang lebih pendek diulang agar satu jalur tetap memenuhi layar lebar. */
  minItems?: number
  /** Durasi per item, agar kecepatannya sama berapa pun jumlah itemnya. */
  secondsPerItem: number
}

/** Dua jalur identik berjalan berdampingan; berhenti saat disorot. */
function Marquee<T>({
  items,
  renderItem,
  minItems = 8,
  secondsPerItem,
  className,
  ...props
}: MarqueeProps<T>) {
  if (items.length === 0) return null

  const repeat = Math.ceil(minItems / items.length)
  const track = Array.from({ length: repeat }, () => items).flat()

  return (
    <div
      data-slot="marquee"
      className={cn(
        "group/marquee relative flex w-full overflow-x-hidden border-y-4 border-border bg-secondary-background text-foreground font-base motion-reduce:overflow-x-auto",
        className,
      )}
      {...props}
    >
      {[0, 1].map((trackIndex) => (
        <ul
          key={trackIndex}
          aria-hidden={trackIndex === 1 || undefined}
          style={{ animationDuration: `${track.length * secondsPerItem}s` }}
          className={cn(
            "flex shrink-0 animate-marquee items-center py-4 group-hover/marquee:[animation-play-state:paused] motion-reduce:animate-none",
            trackIndex === 1 && "motion-reduce:hidden",
          )}
        >
          {track.map((item, i) => {
            const isCopy = trackIndex === 1 || i >= items.length
            return (
              <li
                key={i}
                aria-hidden={isCopy || undefined}
                className={cn("mx-3 shrink-0", isCopy && "motion-reduce:hidden")}
              >
                {renderItem(item, i % items.length)}
              </li>
            )
          })}
        </ul>
      ))}
    </div>
  )
}

export { Marquee }
