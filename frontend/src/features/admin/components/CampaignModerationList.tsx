import { formatRupiah } from "@/lib/format";
import { getCampaigns, reviewCampaign, type CampaignReviewAction } from "../api";
import { askRejectionReason } from "../askRejectionReason";
import type { PerformAction } from "../useAdminActions";
import { useAdminList } from "../useAdminList";
import { AdminList } from "./AdminList";
import { ActionButton, AdminRow } from "./AdminRow";

export function CampaignModerationList({ perform }: { perform: PerformAction }) {
  const list = useAdminList(getCampaigns);

  async function review(id: number, action: CampaignReviewAction) {
    const rejection_reason = askRejectionReason(action, "Perlu perbaikan data");
    const succeeded = await perform(
      () => reviewCampaign(id, { action, rejection_reason }),
      `Kampanye #${id} diperbarui.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <AdminList
      list={list}
      emptyText="Belum ada kampanye."
      renderItem={(campaign) => (
        <AdminRow
          key={campaign.id}
          title={campaign.title}
          meta={`Oleh: ${campaign.user?.name} • Target: ${formatRupiah(campaign.target_amount)}`}
          status={campaign.status}
        >
          <ActionButton tone="success" onClick={() => review(campaign.id, "approve")}>
            Approve
          </ActionButton>
          <ActionButton tone="danger" onClick={() => review(campaign.id, "reject")}>
            Reject
          </ActionButton>
          <ActionButton tone="warning" onClick={() => review(campaign.id, "toggle_featured")}>
            {campaign.is_featured ? "Unfeature" : "Feature"}
          </ActionButton>
          <ActionButton tone="outline" onClick={() => review(campaign.id, "close")}>
            Tutup
          </ActionButton>
        </AdminRow>
      )}
    />
  );
}
