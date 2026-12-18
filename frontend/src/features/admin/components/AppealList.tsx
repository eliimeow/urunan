import { useCallback } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { toast } from "@/components/ui/toast";
import { usePagedList } from "@/hooks/usePagedList";
import { formatDateTime } from "@/lib/format";
import { SUSPENSION_TAGS, tagLabel } from "@/lib/suspension";
import type { AdminAppeal } from "@/types";
import {
  accountAppealQueue,
  campaignAppealQueue,
  reviewAppeal,
  reviewCampaignAppeal,
  type AppealAction,
  type QueueFilters,
} from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, AdminRow } from "./AdminRow";
import { QueueTabs, type QueueTab } from "./QueueTabs";

type AppealKind = "account" | "campaign";

interface KindConfig {
  queue: typeof accountAppealQueue;
  searchable: string;
  review: typeof reviewAppeal;
  /** Yang disuspend, untuk judul konfirmasi. */
  subject: (appeal: AdminAppeal) => string;
  approveDescription: string;
  approveHint: string;
  approved: string;
}

const KINDS: Record<AppealKind, KindConfig> = {
  account: {
    queue: accountAppealQueue,
    searchable: "nama, email, isi banding, alasan suspend",
    review: reviewAppeal,
    subject: (appeal) => appeal.user?.name ?? "pengguna ini",
    approveDescription: "Akun diaktifkan kembali dan pengguna bisa langsung masuk.",
    approveHint: "Aktifkan kembali akun pengguna",
    approved: "Banding disetujui, akun diaktifkan kembali.",
  },
  campaign: {
    queue: campaignAppealQueue,
    searchable: "kampanye, pemilik, isi banding, alasan suspend",
    review: reviewCampaignAppeal,
    subject: (appeal) => `kampanye "${appeal.suspension?.campaign?.title ?? "ini"}"`,
    approveDescription: "Kampanye tampil lagi ke publik dan bisa menerima donasi.",
    approveHint: "Aktifkan kembali kampanye",
    approved: "Banding disetujui, kampanye aktif kembali.",
  },
};

const TABS: QueueTab[] = [
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada banding yang menunggu." },
  { value: "history", label: "Riwayat", statuses: "approved,rejected,permanent", empty: "Belum ada banding yang diputuskan." },
];

export function AppealList({ kind, perform }: { kind: AppealKind; perform: PerformAction }) {
  return (
    <QueueTabs
      key={kind}
      tabs={TABS}
      searchable={KINDS[kind].searchable}
      filter={{ label: "Filter tag", allLabel: "Semua tag", options: SUSPENSION_TAGS }}
      exportCsv={KINDS[kind].queue.exportCsv}
    >
      {(view) => <AppealRows kind={kind} perform={perform} {...view} />}
    </QueueTabs>
  );
}

interface AppealRowsProps {
  kind: AppealKind;
  perform: PerformAction;
  filters: QueueFilters;
  empty: string;
}

function AppealRows({ kind, perform, filters, empty }: AppealRowsProps) {
  const config = KINDS[kind];
  const { q, status, filter } = filters;
  const fetchPage = useCallback((page: number) => KINDS[kind].queue.list({ q, status, filter }, page), [kind, q, status, filter]);
  const list = usePagedList(fetchPage);

  async function review(appeal: AdminAppeal, action: AppealAction) {
    let response: string | null = null;

    if (action === "approve") {
      const confirmed = await confirmAction({
        title: `Setujui banding ${config.subject(appeal)}?`,
        description: config.approveDescription,
        confirmLabel: "Setujui",
        input: { label: "Catatan untuk pengguna (opsional)", placeholder: "Terima kasih atas penjelasannya", maxLength: 1000 },
      });
      if (confirmed === null) return;
      response = confirmed || null;
    } else {
      const reject = action === "reject";
      const reason = await confirmAction({
        title: reject ? `Tolak banding ${config.subject(appeal)}?` : `Jadikan suspend ${config.subject(appeal)} permanen?`,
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

    const success = {
      approve: config.approved,
      reject: "Banding ditolak. Pengguna dapat mengajukan lagi setelah 7 hari.",
      permanent: "Suspend dijadikan permanen.",
    }[action];
    const succeeded = await perform(() => config.review(appeal.id, { action, response }), success);
    if (succeeded) await list.reload();
  }

  return (
    <PagedList
      list={list}
      emptyText={empty}
      renderItem={(appeal) => (
        <AdminRow
          key={appeal.id}
          title={appeal.suspension?.campaign?.title ?? `${appeal.user?.name} (${appeal.user?.email})`}
          meta={
            <>
              {appeal.suspension?.campaign && (
                <span className="block">
                  Pemilik: {appeal.user?.name} ({appeal.user?.email})
                </span>
              )}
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
              <ActionButton tone="success" hint={config.approveHint} onClick={() => review(appeal, "approve")}>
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
