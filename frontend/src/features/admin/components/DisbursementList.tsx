import { useCallback } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { usePagedList } from "@/hooks/usePagedList";
import { formatRupiah } from "@/lib/format";
import { getDisbursements, processDisbursement, type DisbursementResult } from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, AdminRow } from "./AdminRow";
import { QueueTabs, type QueueTab } from "./QueueTabs";

const TABS: QueueTab[] = [
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada permintaan pencairan yang menunggu." },
  { value: "history", label: "Riwayat", statuses: "processed,failed", empty: "Belum ada pencairan yang diproses." },
];

export function DisbursementList({ perform }: { perform: PerformAction }) {
  return (
    <QueueTabs tabs={TABS}>
      {(tab) => <DisbursementRows perform={perform} statuses={tab.statuses} empty={tab.empty} />}
    </QueueTabs>
  );
}

function DisbursementRows({ perform, statuses, empty }: { perform: PerformAction; statuses: string; empty: string }) {
  const fetchPage = useCallback((page: number) => getDisbursements(statuses, page), [statuses]);
  const list = usePagedList(fetchPage);

  async function process(id: number, status: DisbursementResult) {
    const note = await confirmAction({
      title: status === "processed" ? "Tandai dana sudah cair?" : "Tandai pencairan gagal?",
      description:
        status === "processed"
          ? "Pastikan dana sudah ditransfer ke rekening penerima."
          : "Saldo akan dikembalikan ke kampanye dan bisa diajukan lagi.",
      confirmLabel: status === "processed" ? "Tandai Cair" : "Tandai Gagal",
      destructive: status === "failed",
      input: { label: "Catatan transfer / keterangan (opsional)", maxLength: 500 },
    });
    if (note === null) return;

    const succeeded = await perform(
      () => processDisbursement(id, { status, note }),
      `Pencairan #${id} ditandai ${status}.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <PagedList
      list={list}
      emptyText={empty}
      renderItem={(item) => (
        <AdminRow
          key={item.id}
          title={`${formatRupiah(item.amount)} → ${item.bank_name} (${item.account_number_masked})`}
          meta={`${item.campaign?.title} • a.n. ${item.account_holder}`}
          status={item.status}
        >
          <ActionButton tone="success" hint="Dana sudah ditransfer ke penerima" onClick={() => process(item.id, "processed")}>
            Tandai Cair
          </ActionButton>
          <ActionButton tone="danger" hint="Transfer tidak berhasil" onClick={() => process(item.id, "failed")}>
            Gagal
          </ActionButton>
        </AdminRow>
      )}
    />
  );
}
