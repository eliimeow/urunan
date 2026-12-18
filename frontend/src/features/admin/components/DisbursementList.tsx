import { useCallback } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { BankCombobox } from "@/features/students/components/BankCombobox";
import { usePagedList } from "@/hooks/usePagedList";
import { formatRupiah } from "@/lib/format";
import { disbursementQueue, getBankOptions, processDisbursement, type DisbursementResult, type QueueFilters } from "../api";
import type { PerformAction } from "../useAdminActions";
import { useFilterOptions } from "../useFilterOptions";
import { ActionButton, AdminRow } from "./AdminRow";
import { QueueTabs, type QueueTab } from "./QueueTabs";

const TABS: QueueTab[] = [
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada permintaan pencairan yang menunggu." },
  { value: "processed", label: "Sudah Cair", statuses: "processed", empty: "Belum ada dana yang sudah cair." },
  { value: "failed", label: "Gagal", statuses: "failed", empty: "Tidak ada pencairan yang gagal." },
  { value: "history", label: "Riwayat", statuses: "processed,failed", empty: "Belum ada pencairan yang diproses." },
];

export function DisbursementList({ perform }: { perform: PerformAction }) {
  const banks = useFilterOptions(getBankOptions);

  return (
    <QueueTabs
      tabs={TABS}
      searchable="kampanye, pemilik, atas nama, bank"
      filters={[
        {
          param: "bank",
          render: (control) => (
            <div className="w-full sm:w-56">
              <BankCombobox {...control} allLabel="Semua bank" usedBanks={banks.map((bank) => bank.value)} />
            </div>
          ),
        },
      ]}
      exportCsv={disbursementQueue.exportCsv}
    >
      {(view) => <DisbursementRows perform={perform} {...view} />}
    </QueueTabs>
  );
}

function DisbursementRows({ perform, filters, empty }: { perform: PerformAction; filters: QueueFilters; empty: string }) {
  const fetchPage = useCallback((page: number) => disbursementQueue.list(filters, page), [filters]);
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
          {item.status !== "processed" && (
            <ActionButton tone="success" hint="Dana sudah ditransfer ke penerima" onClick={() => process(item.id, "processed")}>
              Tandai Cair
            </ActionButton>
          )}
          {item.status !== "failed" && (
            <ActionButton tone="danger" hint="Transfer tidak berhasil" onClick={() => process(item.id, "failed")}>
              Gagal
            </ActionButton>
          )}
        </AdminRow>
      )}
    />
  );
}
