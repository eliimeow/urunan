import { useCallback, useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { getCategories } from "@/features/campaigns/api";
import { usePagedList } from "@/hooks/usePagedList";
import { formatRupiah } from "@/lib/format";
import { SUSPENSION_TAGS, tagLabel } from "@/lib/suspension";
import type { Campaign } from "@/types";
import {
  campaignQueue,
  getCampaignStatuses,
  reviewCampaign,
  suspendCampaign,
  unsuspendCampaign,
  type CampaignReviewAction,
  type QueueFilters,
} from "../api";
import type { PerformAction } from "../useAdminActions";
import { useFilterOptions } from "../useFilterOptions";
import { ActionButton, AdminRow } from "./AdminRow";
import { CampaignDetailDialog } from "./CampaignDetailDialog";
import { QueueTabs, type QueueTab } from "./QueueTabs";
import { SuspendDialog } from "./SuspendDialog";

const TABS: QueueTab[] = [
  { value: "pending", label: "Menunggu Review", statuses: "pending_review", empty: "Tidak ada kampanye yang menunggu review." },
  { value: "active", label: "Aktif", statuses: "active", empty: "Belum ada kampanye aktif." },
  {
    value: "suspended",
    label: "Disuspend",
    statuses: "suspended",
    empty: "Tidak ada kampanye yang disuspend.",
    filters: [
      { param: "tag", label: "Filter alasan suspend", allLabel: "Semua alasan suspend", options: SUSPENSION_TAGS },
      {
        param: "suspension",
        label: "Filter jenis suspend",
        allLabel: "Sementara & permanen",
        options: [
          { value: "temporary", label: "Sementara" },
          { value: "permanent", label: "Permanen" },
        ],
      },
    ],
  },
  { value: "history", label: "Riwayat", statuses: "rejected,closed,completed,draft", empty: "Belum ada kampanye di riwayat." },
];

const getCategoryOptions = async () =>
  (await getCategories()).map((category) => ({ value: String(category.id), label: category.name }));

interface CampaignModerationListProps {
  perform: PerformAction;
  /** Dipanggil setelah suspend, yang tidak lewat `perform` karena galatnya tampil di formulir. */
  onStatsChanged: () => void;
}

export function CampaignModerationList({ perform, onStatsChanged }: CampaignModerationListProps) {
  const categories = useFilterOptions(getCategoryOptions);

  return (
    <QueueTabs
      tabs={TABS}
      searchable="judul, nama atau email pemilik"
      filters={[{ param: "category_id", label: "Filter kategori", allLabel: "Semua kategori", options: categories }]}
      fetchStatuses={getCampaignStatuses}
      exportCsv={campaignQueue.exportCsv}
    >
      {(view) => <CampaignRows perform={perform} onStatsChanged={onStatsChanged} {...view} />}
    </QueueTabs>
  );
}

interface CampaignRowsProps extends CampaignModerationListProps {
  filters: QueueFilters;
  empty: string;
}

function CampaignRows({ perform, onStatsChanged, filters, empty }: CampaignRowsProps) {
  const fetchPage = useCallback((page: number) => campaignQueue.list(filters, page), [filters]);
  const list = usePagedList(fetchPage);
  const [detail, setDetail] = useState<Campaign | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<Campaign | null>(null);

  /** Mengembalikan true bila aksi berhasil, false bila dibatalkan atau gagal. */
  async function review(id: number, action: CampaignReviewAction): Promise<boolean> {
    let rejection_reason: string | null = null;

    if (action === "reject") {
      const reason = await confirmAction({
        title: "Tolak kampanye ini?",
        description: "Alasan penolakan akan terlihat oleh penggalang dana.",
        confirmLabel: "Tolak",
        destructive: true,
        input: { label: "Alasan penolakan", placeholder: "Perlu perbaikan data", maxLength: 500 },
      });
      if (reason === null) return false;
      rejection_reason = reason || "Perlu perbaikan data";
    }

    if (action === "complete") {
      const confirmed = await confirmAction({
        title: "Tandai kampanye ini selesai?",
        description: "Kampanye tetap tampil ke publik sebagai selesai, tetapi tidak bisa menerima donasi lagi dan tidak bisa diaktifkan kembali.",
        confirmLabel: "Tandai Selesai",
      });
      if (confirmed === null) return false;
    }

    const succeeded = await perform(
      () => reviewCampaign(id, { action, rejection_reason }),
      `Kampanye #${id} diperbarui.`
    );
    if (succeeded) await list.reload();
    return succeeded;
  }

  /** Detail ditutup dulu agar tidak menumpuk dengan dialog konfirmasi, lalu dibuka lagi bila batal. */
  async function reviewFromDetail(campaign: Campaign, action: CampaignReviewAction) {
    setDetail(null);
    const succeeded = await review(campaign.id, action);
    if (!succeeded) setDetail(campaign);
  }

  async function unsuspend(campaign: Campaign) {
    const confirmed = await confirmAction({
      title: "Cabut suspend kampanye ini?",
      description: "Kampanye tampil lagi ke publik dan bisa menerima donasi. Banding yang masih menunggu dianggap disetujui.",
      confirmLabel: "Unsuspend",
    });
    if (confirmed === null) return;

    const succeeded = await perform(() => unsuspendCampaign(campaign.id), `Suspend kampanye #${campaign.id} dicabut.`);
    if (succeeded) await list.reload();
  }

  function renderActions(campaign: Campaign) {
    const detailButton = (label: string) => (
      <ActionButton tone="neutral" hint="Lihat isi lengkap kampanye dan dokumennya" onClick={async () => setDetail(campaign)}>
        {label}
      </ActionButton>
    );

    switch (campaign.status) {
      case "pending_review":
        return (
          <>
            {detailButton("Tinjau")}
            <ActionButton tone="success" hint="Setujui dan tampilkan ke publik" onClick={async () => void (await review(campaign.id, "approve"))}>
              Approve
            </ActionButton>
            <ActionButton tone="danger" hint="Tolak dan tuliskan alasannya" onClick={async () => void (await review(campaign.id, "reject"))}>
              Reject
            </ActionButton>
          </>
        );
      case "active":
        return (
          <>
            <ActionButton tone="danger" hint="Tangguhkan sementara; pemilik bisa mengajukan banding" onClick={async () => setSuspendTarget(campaign)}>
              Suspend
            </ActionButton>
            <ActionButton
              tone="warning"
              hint={campaign.is_featured ? "Hapus label Mendesak" : "Beri label Mendesak"}
              onClick={async () => void (await review(campaign.id, "toggle_featured"))}
            >
              {campaign.is_featured ? "Unfeature" : "Feature"}
            </ActionButton>
            <ActionButton tone="neutral" hint="Tandai selesai; tetap tampil, tetapi tidak menerima donasi lagi" onClick={async () => void (await review(campaign.id, "complete"))}>
              Completed
            </ActionButton>
          </>
        );
      case "suspended":
        return (
          <>
            <ActionButton tone="success" hint="Aktifkan kembali kampanye ini" onClick={() => unsuspend(campaign)}>
              Unsuspend
            </ActionButton>
          </>
        );
      default:
        return detailButton("Detail");
    }
  }

  return (
    <>
      <PagedList
        list={list}
        emptyText={empty}
        renderItem={(campaign) => (
          <AdminRow
            key={campaign.id}
            title={campaign.title}
            meta={
              <>
                Oleh: {campaign.user?.name} • Target: {formatRupiah(campaign.target_amount)}
                {campaign.active_suspension && (
                  <span className="mt-1 block">
                    <strong>
                      {tagLabel(campaign.active_suspension.tag)}
                      {campaign.active_suspension.is_permanent && " (permanen)"}
                    </strong>
                    : {campaign.active_suspension.reason}
                    {campaign.active_suspension.admin && ` — oleh ${campaign.active_suspension.admin.name}`}
                  </span>
                )}
              </>
            }
            status={campaign.status}
          >
            {renderActions(campaign)}
          </AdminRow>
        )}
      />

      {detail && (
        <CampaignDetailDialog
          key={detail.id}
          campaignId={detail.id}
          title={detail.title}
          onClose={() => setDetail(null)}
          actions={
            detail.status === "pending_review" && (
              <>
                <ActionButton tone="danger" hint="Tolak dan tuliskan alasannya" onClick={() => reviewFromDetail(detail, "reject")}>
                  Reject
                </ActionButton>
                <ActionButton tone="success" hint="Setujui dan tampilkan ke publik" onClick={() => reviewFromDetail(detail, "approve")}>
                  Approve
                </ActionButton>
              </>
            )
          }
        />
      )}

      {suspendTarget && (
        <SuspendDialog
          key={suspendTarget.id}
          name={`"${suspendTarget.title}"`}
          description="Kampanye disembunyikan dari publik, donasi dan pencairan dana dihentikan sementara. Pemilik melihat tag, pesan, dan nama Anda, lalu bisa mengajukan banding."
          recipient="pemilik kampanye"
          suspend={({ tag, reason }) => suspendCampaign(suspendTarget.id, { tag, reason })}
          onClose={() => setSuspendTarget(null)}
          onSuspended={() => {
            setSuspendTarget(null);
            onStatsChanged();
            list.reload();
          }}
        />
      )}
    </>
  );
}
