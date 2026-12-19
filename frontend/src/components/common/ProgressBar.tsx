import { useEffect, useRef, useState } from "react";
import { Hint } from "@/components/common/Hint";
import { Progress } from "@/components/ui/progress";

/** Bar terisi dari 0 saat pertama kali terlihat di layar. */
export function ProgressBar({ percent, className }: { percent: number; className?: string }) {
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
      <Hint label={`${percent}% dari target terkumpul`}>
        <div>
          <Progress
            value={visible ? percent : 0}
            aria-label="Dana terkumpul"
            className="**:data-[slot=progress-indicator]:duration-1400 **:data-[slot=progress-indicator]:ease-out motion-reduce:**:data-[slot=progress-indicator]:transition-none"
          />
        </div>
      </Hint>
    </div>
  );
}
