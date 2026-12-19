import { useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { BankCombobox } from "@/features/students/components/BankCombobox";
import { useFilteredList } from "@/hooks/useFilteredList";
import { formatRupiah } from "@/lib/format";
import type { Disbursement } from "@/types";
import { disbursementQueue, getBankOptions, processDisbursement } from "../api";
import type { ListFilters } from "@/lib/filtered-list";
import type { PerformAction } from "../useAdminActions";
import { useFilterOptions } from "@/hooks/useFilterOptions";
import { ActionButton, DataRow } from "@/components/common/DataRow";
import { DisbursementDetailDialog } from "@/features/disbursements/components/DisbursementDetailDialog";
import { ListTabs, type ListTab } from "@/components/common/ListTabs";
import { MarkPaidDialog } from "./MarkPaidDialog";

const TABS: ListTab[] = [
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada permintaan pencairan yang menunggu." },
  { value: "processed", label: "Sudah Cair", statuses: "processed", empty: "Belum ada dana yang sudah cair." },
  { value: "failed", label: "Gagal", statuses: "failed", empty: "Tidak ada pencairan yang gagal." },
  { value: "history", label: "Riwayat", statuses: "processed,failed", empty: "Belum ada pencairan yang diproses." },
];

export function DisbursementList({ perform }: { perform: PerformAction }) {
  const banks = useFilterOptions(getBankOptions);

  return (
    <ListTabs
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
    </ListTabs>
  );
}

function DisbursementRows({ perform, filters, empty }: { perform: PerformAction; filters: ListFilters; empty: string }) {
  const list = useFilteredList(disbursementQueue, filters);
  const [detail, setDetail] = useState<Disbursement | null>(null);
  const [paying, setPaying] = useState<Disbursement | null>(null);

  async function markFailed(id: number) {
    const note = await confirmAction({
      title: "Tandai pencairan gagal?",
      description: "Saldo akan dikembalikan ke kampanye dan bisa diajukan lagi.",
      confirmLabel: "Tandai Gagal",
      destructive: true,
      input: { label: "Keterangan (opsional)", maxLength: 500 },
    });
    if (note === null) return;

    const succeeded = await perform(
      () => processDisbursement(id, { status: "failed", note }),
      `Pencairan #${id} ditandai gagal.`
    );
    if (succeeded) await list.reload();
  }

  return (
    <>
      <PagedList
        list={list}
        emptyText={empty}
        renderItem={(item) => (
          <DataRow
            key={item.id}
            title={`${formatRupiah(item.amount)} → ${item.bank_name} (${item.account_number_masked})`}
            meta={`${item.campaign?.title} • a.n. ${item.account_holder}`}
            status={item.status}
            onOpen={() => setDetail(item)}
          >
            {item.status !== "processed" && (
              <ActionButton tone="success" hint="Dana sudah ditransfer ke penerima" onClick={async () => setPaying(item)}>
                Tandai Cair
              </ActionButton>
            )}
            {item.status !== "failed" && (
              <ActionButton tone="danger" hint="Transfer tidak berhasil" onClick={() => markFailed(item.id)}>
                Gagal
              </ActionButton>
            )}
          </DataRow>
        )}
      />

      {paying && (
        <MarkPaidDialog
          disbursement={paying}
          perform={perform}
          onClose={() => setPaying(null)}
          onSaved={() => {
            setPaying(null);
            list.reload();
          }}
        />
      )}
      {detail && <DisbursementDetailDialog disbursement={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
