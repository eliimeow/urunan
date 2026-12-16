import { formatRupiah } from "@/lib/format";
import { getDisbursements, processDisbursement, type DisbursementResult } from "../api";
import type { PerformAction } from "../useAdminActions";
import { useAdminList } from "../useAdminList";
import { AdminList } from "./AdminList";
import { ActionButton, AdminRow } from "./AdminRow";

export function DisbursementList({ perform }: { perform: PerformAction }) {
  const list = useAdminList(getDisbursements);

  async function process(id: number, status: DisbursementResult) {
    const note = prompt("Catatan transfer / keterangan:") || "";
    const succeeded = await perform(
      () => processDisbursement(id, { status, note }),
      `Pencairan #${id} ditandai ${status}.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <AdminList
      list={list}
      emptyText="Belum ada permintaan pencairan dana."
      renderItem={(item) => (
        <AdminRow
          key={item.id}
          title={`${formatRupiah(item.amount)} → ${item.bank_name} (${item.account_number_masked})`}
          meta={`${item.campaign?.title} • a.n. ${item.account_holder}`}
          status={item.status}
        >
          <ActionButton tone="success" onClick={() => process(item.id, "processed")}>
            Tandai Cair
          </ActionButton>
          <ActionButton tone="danger" onClick={() => process(item.id, "failed")}>
            Gagal
          </ActionButton>
        </AdminRow>
      )}
    />
  );
}
