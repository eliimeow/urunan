import { useState } from "react";
import { PanelCard } from "@/components/common/PanelCard";
import { Reveal } from "@/components/common/Reveal";
import { Tabs } from "@/components/common/Tabs";
import type { Disbursement } from "@/types";
import { disbursementTabs, summarizeDisbursements } from "../utils";
import { DisbursementRow } from "./DisbursementRow";
import { DisbursementSummaryCards } from "./DisbursementSummaryCards";

/** Riwayat penarikan satu kampanye; datanya sudah ikut dimuat bersama halaman kelola. */
export function CampaignDisbursementHistory({ disbursements }: { disbursements: Disbursement[] }) {
  const [value, setValue] = useState("all");
  const summary = summarizeDisbursements(disbursements);
  const tabs = disbursementTabs(summary, "Belum ada penarikan dari kampanye ini.");
  const active = tabs.find((tab) => tab.value === value) ?? tabs[0];
  const shown = disbursements.filter((item) => !active.statuses || item.status === active.statuses);

  return (
    <div className="space-y-6">
      <DisbursementSummaryCards summary={summary} />
      <PanelCard title="Riwayat Penarikan Kampanye Ini">
        <Tabs items={tabs} value={active.value} onChange={setValue} />
        <div className="mt-4 space-y-3">
          {shown.length === 0 ? (
            <p className="py-8 text-center">{active.empty}</p>
          ) : (
            shown.map((item) => (
              <Reveal key={item.id} from="left">
                <DisbursementRow disbursement={item} />
              </Reveal>
            ))
          )}
        </div>
      </PanelCard>
    </div>
  );
}
