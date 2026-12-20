import { Reveal } from "@/components/common/Reveal";
import { TierBadge } from "@/components/common/TierBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import type { Fundraiser } from "@/types";

export function FundraiserHeader({ fundraiser }: { fundraiser: Fundraiser }) {
  const student = fundraiser.student_profile;
  const stats = [
    { label: "Kampanye", value: formatNumber(fundraiser.campaigns_count) },
    { label: "Total terkumpul", value: formatRupiah(fundraiser.total_collected) },
    { label: "Donatur", value: formatNumber(fundraiser.total_donors) },
  ];

  return (
    <Card>
      <CardContent>
        <div className="flex flex-wrap items-center gap-5">
          <UserAvatar name={fundraiser.name} src={fundraiser.avatar} className="size-20" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0 text-2xl md:text-3xl">{fundraiser.name}</h1>
              {fundraiser.tier && <TierBadge tier={fundraiser.tier} />}
            </div>
            {student && (
              <p className="mt-1 text-sm">
                {[student.major, student.faculty, student.university].filter(Boolean).join(" • ")}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              {student?.verification_status === "approved" && (
                <Badge className="bg-main">Mahasiswa Terverifikasi</Badge>
              )}
              <span>Bergabung {formatDate(fundraiser.joined_at)}</span>
            </div>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 border-t-2 border-border pt-5 sm:grid-cols-3">
          {stats.map((stat) => (
            <Reveal key={stat.label} from="scale" className="rounded-base border-2 border-border bg-background p-4">
              <dt className="text-sm">{stat.label}</dt>
              <dd className="text-xl font-heading">{stat.value}</dd>
            </Reveal>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
