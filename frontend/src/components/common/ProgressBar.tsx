import { Hint } from "@/components/common/Hint";
import { Progress } from "@/components/ui/progress";

export function ProgressBar({ percent, className }: { percent: number; className?: string }) {
  return (
    <Hint label={`${percent}% dari target terkumpul`}>
      <div className={className}>
        <Progress value={percent} aria-label="Dana terkumpul" />
      </div>
    </Hint>
  );
}
