import { useState, type FormEvent, type ReactNode } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import type { RunAction } from "@/lib/run-action";
import { cn } from "@/lib/utils";

/** Props bersama untuk form di panel "Kelola" kampanye. */
export interface CampaignActionFormProps {
  campaignId: number;
  run: RunAction;
  onSuccess: () => Promise<void>;
}

interface ManagePanelFormProps {
  title: string;
  submitLabel: string;
  submitClassName?: string;
  onSubmit: () => Promise<void>;
  children: ReactNode;
}

export function ManagePanelForm({
  title,
  submitLabel,
  submitClassName,
  onSubmit,
  children,
}: ManagePanelFormProps) {
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit();
    setSubmitting(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-base border-2 border-border bg-background p-4"
    >
      <p className="font-heading">{title}</p>
      {children}
      <LoadingButton
        type="submit"
        size="sm"
        loading={submitting}
        className={cn("mt-auto w-full", submitClassName)}
      >
        {submitLabel}
      </LoadingButton>
    </form>
  );
}
