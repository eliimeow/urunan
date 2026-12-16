interface ProgressBarProps {
  percent: number;
  className: string;
  barClassName?: string;
}

export function ProgressBar({ percent, className, barClassName = "" }: ProgressBarProps) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${className}`}>
      <div
        className={`h-full rounded-full bg-emerald-600 ${barClassName}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
