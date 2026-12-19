import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AppealStatus, Campaign, Disbursement, Donation, ReportItem, StudentProfile } from "@/types";

export type Status =
  | Campaign["status"]
  | Disbursement["status"]
  | Donation["status"]
  | ReportItem["status"]
  | StudentProfile["verification_status"]
  | AppealStatus
  | "suspended"
  | "inactive";

const STATUS_STYLES: Record<Status, string> = {
  active: "bg-main",
  approved: "bg-main",
  completed: "bg-main",
  paid: "bg-main",
  processed: "bg-main",
  resolved: "bg-main",
  pending: "bg-warning",
  pending_review: "bg-warning",
  open: "bg-warning",
  investigating: "bg-info",
  refunded: "bg-accent",
  rejected: "bg-danger",
  suspended: "bg-danger",
  permanent: "bg-danger",
  failed: "bg-danger",
  inactive: "bg-secondary-background",
  draft: "bg-secondary-background",
  closed: "bg-secondary-background",
  expired: "bg-secondary-background",
  cancelled: "bg-secondary-background",
  dismissed: "bg-secondary-background",
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <Badge className={cn("font-heading uppercase", STATUS_STYLES[status], className)}>
      {status.replace("_", " ")}
    </Badge>
  );
}
