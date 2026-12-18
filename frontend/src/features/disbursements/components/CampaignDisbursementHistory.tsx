import { useState } from "react";
import { Reveal } from "@/components/common/Reveal";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Disbursement } from "@/types";
import { summarizeDisbursements, type DisbursementFilter } from "../utils";
import { DisbursementRow } from "./DisbursementRow";
import { DisbursementSummaryCards } from "./DisbursementSummaryCards";

/** Riwayat penarikan satu kampanye; datanya sudah ikut dimuat bersama halaman kelola. */
export function CampaignDisbursementHistory({ disbursements }: { disbursements: Disbursement[] }) {
  const [filter, setFilter] = useState<DisbursementFilter>("all");
  const shown = disbursements.filter((item) => filter === "all" || item.status === filter);

  return (
    <div className="space-y-6">
      <DisbursementSummaryCards summary={summarizeDisbursements(disbursements)} filter={filter} onFilterChange={setFilter} />
      <Reveal>
        <Card>
          <CardHeader>
            <h2 className="text-xl">Riwayat Penarikan Kampanye Ini</h2>
          </CardHeader>
          <CardContent className="space-y-3">
            {shown.length === 0 ? (
              <p className="py-8 text-center">
                {filter === "all" ? "Belum ada penarikan dari kampanye ini." : "Tidak ada penarikan dengan status ini."}
              </p>
            ) : (
              shown.map((item) => (
                <Reveal key={item.id} from="left">
                  <DisbursementRow disbursement={item} />
                </Reveal>
              ))
            )}
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
