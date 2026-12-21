import { Ban, Gavel, MessageSquareText, Paperclip, Scale } from "lucide-react";
import { useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { StatusBadge } from "@/components/common/StatusBadge";
import { toast } from "@/components/ui/toast";
import { useFilteredList } from "@/hooks/useFilteredList";
import { formatDateTime } from "@/lib/format";
import { SUSPENSION_TAGS, tagLabel } from "@/lib/suspension";
import type { AdminAppeal } from "@/types";
import {
  accountAppealQueue,
  campaignAppealQueue,
  openAppealAttachment,
  openCampaignAppealAttachment,
  reviewAppeal,
  reviewCampaignAppeal,
  type AppealAction,
} from "../api";
import type { ListFilters } from "@/lib/filtered-list";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, DataRow } from "@/components/common/DataRow";
import { DetailDialog, FileRow, Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { ListTabs, type ListTab } from "@/components/common/ListTabs";

type AppealKind = "account" | "campaign";

interface KindConfig {
  queue: typeof accountAppealQueue;
  searchable: string;
  review: typeof reviewAppeal;
  openAttachment: typeof openAppealAttachment;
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
    openAttachment: openAppealAttachment,
    subject: (appeal) => appeal.user?.name ?? "pengguna ini",
    approveDescription: "Akun diaktifkan kembali dan pengguna bisa langsung masuk.",
    approveHint: "Aktifkan kembali akun pengguna",
    approved: "Banding disetujui, akun diaktifkan kembali.",
  },
  campaign: {
    queue: campaignAppealQueue,
    searchable: "kampanye, pemilik, isi banding, alasan suspend",
    review: reviewCampaignAppeal,
    openAttachment: openCampaignAppealAttachment,
    subject: (appeal) => `kampanye "${appeal.suspension?.campaign?.title ?? "ini"}"`,
    approveDescription: "Kampanye tampil lagi ke publik dan bisa menerima donasi.",
    approveHint: "Aktifkan kembali kampanye",
    approved: "Banding disetujui, kampanye aktif kembali.",
  },
};

const TABS: ListTab[] = [
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada banding yang menunggu." },
  { value: "history", label: "Riwayat", statuses: "approved,rejected,permanent", empty: "Belum ada banding yang diputuskan." },
];

export function AppealList({ kind, perform }: { kind: AppealKind; perform: PerformAction }) {
  return (
    <ListTabs
      key={kind}
      tabs={TABS}
      searchable={KINDS[kind].searchable}
      filters={[{ param: "tag", label: "Filter tag", allLabel: "Semua tag", options: SUSPENSION_TAGS }]}
      exportCsv={KINDS[kind].queue.exportCsv}
    >
      {(view) => <AppealRows kind={kind} perform={perform} {...view} />}
    </ListTabs>
  );
}

const appealTitle = (appeal: AdminAppeal): string =>
  appeal.suspension?.campaign?.title ?? `${appeal.user?.name} (${appeal.user?.email})`;

interface AppealRowsProps {
  kind: AppealKind;
  perform: PerformAction;
  filters: ListFilters;
  empty: string;
}

function AppealRows({ kind, perform, filters, empty }: AppealRowsProps) {
  const config = KINDS[kind];
  const list = useFilteredList(KINDS[kind].queue, filters);
  const [detail, setDetail] = useState<AdminAppeal | null>(null);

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
    <>
      <PagedList
        list={list}
        emptyText={empty}
        renderItem={(appeal) => (
          <DataRow
            key={appeal.id}
            title={appealTitle(appeal)}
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
                {appeal.attachments.length > 0 && <span className="mt-1 block">{appeal.attachments.length} lampiran</span>}
                {appeal.status !== "pending" && (
                  <span className="mt-1 block">
                    Keputusan {appeal.reviewer ? `oleh ${appeal.reviewer.name} ` : ""}({formatDateTime(appeal.reviewed_at)})
                    {appeal.admin_response && `: “${appeal.admin_response}”`}
                  </span>
                )}
              </>
            }
            status={appeal.status}
            onOpen={() => setDetail(appeal)}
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
          </DataRow>
        )}
      />

      {detail && (
        <DetailDialog
          title={appealTitle(detail)}
          description={`Detail banding #${detail.id}`}
          icon={Scale}
          tone="bg-highlight"
          status={detail.status}
          onClose={() => setDetail(null)}
        >
          <Section title="Isi banding" icon={MessageSquareText} tone="bg-warning">
            <TextBlock>{detail.message}</TextBlock>
            <div className="border-t-2 border-border">
              <InfoGrid>
                <Info label={kind === "campaign" ? "Pemilik" : "Pengguna"}>{detail.user?.name ?? "-"}</Info>
                <Info label="Email">{detail.user?.email ?? "-"}</Info>
                <Info label="Diajukan" wide={!detail.suspension?.campaign}>
                  {formatDateTime(detail.created_at)}
                </Info>
                {detail.suspension?.campaign && (
                  <Info label="Status kampanye">
                    <StatusBadge status={detail.suspension.campaign.status} />
                  </Info>
                )}
              </InfoGrid>
            </div>
          </Section>
          {detail.attachments.length > 0 && (
            <Section title={`Lampiran (${detail.attachments.length})`} icon={Paperclip} tone="bg-info">
              <ul className="space-y-3 p-4">
                {detail.attachments.map((attachment) => (
                  <FileRow
                    key={attachment.id}
                    label={attachment.name}
                    onOpen={() => config.openAttachment(detail.id, attachment.id)}
                  />
                ))}
              </ul>
            </Section>
          )}
          {detail.suspension && (
            <Section title="Suspend" icon={Ban} tone="bg-danger">
              <InfoGrid>
                <Info label="Tag">
                  {tagLabel(detail.suspension.tag)}
                  {detail.suspension.is_permanent && " (permanen)"}
                </Info>
                <Info label="Disuspend oleh">
                  {detail.suspension.admin?.name ?? "admin"}, {formatDateTime(detail.suspension.created_at)}
                </Info>
                <Info label="Alasan" wide>
                  {detail.suspension.reason}
                </Info>
              </InfoGrid>
            </Section>
          )}
          {detail.status !== "pending" && (
            <Section title="Keputusan" icon={Gavel}>
              <InfoGrid>
                <Info label="Diputuskan oleh">{detail.reviewer?.name ?? "admin"}</Info>
                <Info label="Waktu">{formatDateTime(detail.reviewed_at)}</Info>
                <Info label="Catatan" wide>
                  {detail.admin_response || "Tanpa catatan."}
                </Info>
              </InfoGrid>
            </Section>
          )}
        </DetailDialog>
      )}
    </>
  );
}
