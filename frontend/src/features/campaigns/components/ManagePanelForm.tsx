import type { FormEvent, ReactNode } from "react";
import type { RunAction } from "@/hooks/useActionFeedback";

/** Props bersama untuk form di panel "Kelola" kampanye. */
export interface CampaignActionFormProps {
  campaignId: number;
  run: RunAction;
  onSuccess: () => Promise<void>;
}

interface ManagePanelFormProps {
  title: string;
  submitLabel: string;
  submitClassName: string;
  onSubmit: () => void;
  children: ReactNode;
}

export function ManagePanelForm({
  title,
  submitLabel,
  submitClassName,
  onSubmit,
  children,
}: ManagePanelFormProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded-xl bg-slate-50 p-3">
      <p className="text-xs font-bold text-slate-800">{title}</p>
      {children}
      <button className={`w-full rounded-lg py-1.5 text-xs font-semibold text-white ${submitClassName}`}>
        {submitLabel}
      </button>
    </form>
  );
}
