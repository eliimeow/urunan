import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { toast } from "@/components/ui/toast";
import { usePagedList } from "@/hooks/usePagedList";
import { formatDateTime } from "@/lib/format";
import { tagLabel } from "@/lib/suspension";
import type { AdminAppeal } from "@/types";
import { getAppeals, reviewAppeal, type AppealAction } from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, AdminRow } from "./AdminRow";

const SUCCESS: Record<AppealAction, string> = {
  approve: "Banding disetujui, akun diaktifkan kembali.",
  reject: "Banding ditolak. Pengguna dapat mengajukan lagi setelah 7 hari.",
  permanent: "Suspend dijadikan permanen.",
};

export function AppealList({ perform }: { perform: PerformAction }) {
  const list = usePagedList(getAppeals);

  async function review(appeal: AdminAppeal, action: AppealAction) {
    let response: string | null = null;

    if (action === "approve") {
      const confirmed = await confirmAction({
        title: `Setujui banding ${appeal.user?.name}?`,
        description: "Akun diaktifkan kembali dan pengguna bisa langsung masuk.",
        confirmLabel: "Setujui",
        input: { label: "Catatan untuk pengguna (opsional)", placeholder: "Terima kasih atas penjelasannya", maxLength: 1000 },
      });
      if (confirmed === null) return;
      response = confirmed || null;
    } else {
      const reject = action === "reject";
      const reason = await confirmAction({
        title: reject ? `Tolak banding ${appeal.user?.name}?` : `Jadikan suspend ${appeal.user?.name} permanen?`,
        description: reject
          ? "Pengguna baru bisa mengajukan banding lagi setelah 1 minggu."
          : "Pengguna tidak akan bisa mengajukan banding lagi. Tindakan ini tidak bisa dibatalkan kecuali Anda mencabut suspend secara manual.",
        confirmLabel: reject ? "Tolak" : "Suspend Permanen",
        destructive: true,
        input: { label: "Alasan keputusan (dibaca pengguna)", placeholder: "Bukti pelanggaran masih kuat", maxLength: 1000 },
      });
      if (reason === null) return;
      if (!reason) {
        toast.add({ type: "error", title: "Alasan wajib diisi", description: "Pengguna perlu tahu alasan keputusan Anda." });
        return;
      }
      response = reason;
    }

    const succeeded = await perform(() => reviewAppeal(appeal.id, { action, response }), SUCCESS[action]);
    if (succeeded) await list.reload();
  }

  return (
    <PagedList
      list={list}
      emptyText="Belum ada banding."
      renderItem={(appeal) => (
        <AdminRow
          key={appeal.id}
          title={`${appeal.user?.name} (${appeal.user?.email})`}
          meta={
            <>
              <span className="block">
                <strong>{appeal.suspension ? tagLabel(appeal.suspension.tag) : "Suspend"}</strong>
                {appeal.suspension?.is_permanent && " (permanen)"}
                {appeal.suspension?.admin && ` — oleh ${appeal.suspension.admin.name}`}
              </span>
              <span className="mt-1 block">Alasan suspend: {appeal.suspension?.reason}</span>
              <span className="mt-1 block">
                Banding ({formatDateTime(appeal.created_at)}): “{appeal.message}”
              </span>
              {appeal.status !== "pending" && (
                <span className="mt-1 block">
                  Keputusan {appeal.reviewer ? `oleh ${appeal.reviewer.name} ` : ""}({formatDateTime(appeal.reviewed_at)})
                  {appeal.admin_response && `: “${appeal.admin_response}”`}
                </span>
              )}
            </>
          }
          status={appeal.status}
        >
          {appeal.status === "pending" && (
            <>
              <ActionButton tone="success" hint="Aktifkan kembali akun pengguna" onClick={() => review(appeal, "approve")}>
                Approve
              </ActionButton>
              <ActionButton tone="warning" hint="Tolak; pengguna bisa banding lagi setelah 1 minggu" onClick={() => review(appeal, "reject")}>
                Reject
              </ActionButton>
              <ActionButton tone="danger" hint="Tolak dan tutup kemungkinan banding selamanya" onClick={() => review(appeal, "permanent")}>
                Suspend Permanen
              </ActionButton>
            </>
          )}
        </AdminRow>
      )}
    />
  );
}
