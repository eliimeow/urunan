import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveAssetUrl } from "@/lib/assets";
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
          <Avatar className="size-20">
            <AvatarImage src={resolveAssetUrl(fundraiser.avatar) ?? undefined} alt={fundraiser.name} />
            <AvatarFallback className="text-3xl">{fundraiser.name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl md:text-3xl">{fundraiser.name}</h1>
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
            <div key={stat.label} className="rounded-base border-2 border-border bg-background p-4">
              <dt className="text-sm">{stat.label}</dt>
              <dd className="text-xl font-heading">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
