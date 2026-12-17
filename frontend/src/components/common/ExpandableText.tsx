import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Teks panjang dipotong; tombol "Baca selengkapnya" hanya muncul bila teksnya memang terpotong. */
export function ExpandableText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || expanded) return;

    // Lebar layar memengaruhi jumlah baris, jadi diukur ulang saat ukurannya berubah
    const observer = new ResizeObserver(() =>
      setOverflowing(element.scrollHeight > element.clientHeight + 1)
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div>
      <div ref={ref} className={cn("break-words whitespace-pre-line", className, !expanded && "line-clamp-6")}>
        {text}
      </div>
      {(overflowing || expanded) && (
        <Button
          variant="neutral"
          size="xs"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="mt-3"
        >
          {expanded ? "Tampilkan lebih sedikit" : "Baca selengkapnya"}
        </Button>
      )}
    </div>
  );
}
