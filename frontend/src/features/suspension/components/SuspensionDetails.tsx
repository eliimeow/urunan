import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import { tagLabel } from "@/lib/suspension";
import type { SuspensionView } from "@/types";

/** Tag, pesan admin, dan pelaku suspend; dipakai untuk akun maupun kampanye. */
export function SuspensionDetails({ suspension }: { suspension: NonNullable<SuspensionView["suspension"]> }) {
  return (
    <div className="mt-5 space-y-3 rounded-base border-2 border-border bg-background p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-danger font-heading uppercase">{tagLabel(suspension.tag)}</Badge>
        {suspension.is_permanent && <Badge className="bg-secondary-background font-heading uppercase">Permanen</Badge>}
      </div>
      <div>
        <p className="text-xs uppercase">Pesan dari admin</p>
        <p className="mt-1 whitespace-pre-line">{suspension.reason}</p>
      </div>
      <p className="text-sm">
        Disuspend oleh <strong>{suspension.suspended_by ?? "admin"}</strong> pada {formatDateTime(suspension.suspended_at)}
      </p>
    </div>
  );
}
