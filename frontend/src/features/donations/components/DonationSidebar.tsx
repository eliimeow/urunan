import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { acceptsDonations } from "@/features/campaigns/utils";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { FundingSummary } from "./FundingSummary";

/** Ringkasan dana dan tombol menuju halaman donasi. */
export function DonationSidebar({ campaign }: { campaign: Campaign }) {
  return (
    <Card className="sticky top-24">
      <CardContent>
        <FundingSummary campaign={campaign} />
        {acceptsDonations(campaign) ? (
          <Link
            href={`/campaigns/${campaign.slug}/donate`}
            className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full")}
          >
            Donasi Sekarang
          </Link>
        ) : (
          <Button size="lg" disabled className="mt-6 w-full">
            Donasi Ditutup
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
