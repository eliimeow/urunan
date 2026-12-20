import { useEffect, useRef, useState } from "react";
import { Hint } from "@/components/common/Hint";
import { Progress } from "@/components/ui/progress";
import { formatNumber } from "@/lib/format";

interface ProgressBarProps {
  /** Boleh lebih dari 100: bar tampil penuh, angkanya tetap apa adanya. */
  percent: number;
  /** Nama bar untuk pembaca layar. */
  label?: string;
  hint?: string;
  className?: string;
}

/** Bar terisi dari 0 saat pertama kali terlihat di layar. Bawaannya untuk dana kampanye. */
export function ProgressBar({
  percent,
  label = "Dana terkumpul",
  hint = `${formatNumber(percent)}% dari target terkumpul`,
  className,
}: ProgressBarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      <Hint label={hint}>
        <div>
          <Progress
            value={visible ? percent : 0}
            aria-label={label}
            getAriaValueText={() => `${formatNumber(percent)}%`}
            className="**:data-[slot=progress-indicator]:duration-1400 **:data-[slot=progress-indicator]:ease-out motion-reduce:**:data-[slot=progress-indicator]:transition-none"
          />
        </div>
      </Hint>
    </div>
  );
}
