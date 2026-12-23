import { useSearchParams } from "next/navigation";
import { BadgeCheck, CalendarClock, GraduationCap, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { EmptyNote } from "@/components/common/EmptyNote";
import { ExpandableText } from "@/components/common/ExpandableText";
import { Reveal } from "@/components/common/Reveal";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card } from "@/components/ui/card";
import { resolveAssetUrl } from "@/lib/assets";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Campaign, CampaignUpdate } from "@/types";
import { isPublished } from "../utils";
import { DonorList } from "./DonorList";
import { FundUsagePanel } from "./FundUsagePanel";

type ContentTab = "story" | "updates" | "funds" | "donors";

/** Tab cerita, kabar terbaru, pemakaian dana, dan daftar donatur. `?tab=` membukanya langsung, misalnya dari notifikasi. */
export function CampaignContent({ campaign }: { campaign: Campaign }) {
  const requested = useSearchParams().get("tab");
  return <ContentTabs key={requested} campaign={campaign} requested={requested} />;
}

function ContentTabs({ campaign, requested }: { campaign: Campaign; requested: string | null }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const updates = campaign.updates ?? [];

  const tabs: TabItem<ContentTab>[] = [
    { value: "story", label: "Cerita" },
    { value: "updates", label: `Kabar (${updates.length})` },
    { value: "funds", label: "Dana" },
    { value: "donors", label: `Donatur (${campaign.donors_count})` },
  ];
  const opened = tabs.find((item) => item.value === requested)?.value;
  const [tab, setTab] = useState<ContentTab>(opened ?? "story");

  // Tabnya ada di bawah kepala halaman, jadi tautan yang menunjuk satu tab langsung menuju ke sana
  useEffect(() => {
    if (opened) cardRef.current?.scrollIntoView();
  }, [opened]);

  return (
    <Card ref={cardRef} className="scroll-mt-24 gap-0 overflow-hidden py-0">
      <div className="border-b-2 border-border bg-info p-4 sm:px-6">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </div>
      <div className="p-5 sm:p-6">
        {tab === "story" && <Story campaign={campaign} />}
        {tab === "updates" && <UpdateList updates={updates} />}
        {tab === "funds" && <FundUsagePanel campaignId={campaign.id} />}
        {tab === "donors" && <DonorList campaign={campaign} />}
      </div>
    </Card>
  );
}

function Story({ campaign }: { campaign: Campaign }) {
  const university = campaign.user?.student_profile?.university;

  return (
    <Reveal>
      <ExpandableText text={campaign.story} className="leading-relaxed md:text-lg md:leading-relaxed" />
      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {university && <Fact icon={GraduationCap} tone="bg-accent" label="Kampus" value={university} />}
        <Fact icon={CalendarClock} tone="bg-warning" label="Batas donasi" value={formatDate(campaign.deadline_at)} />
        {isPublished(campaign) && <Fact icon={BadgeCheck} tone="bg-main" label="Peninjauan" value="Lolos tinjauan admin" />}
      </dl>
    </Reveal>
  );
}

function Fact({ icon: Icon, tone, label, value }: { icon: LucideIcon; tone: string; label: string; value: string }) {
  return (
    <div className={cn("rounded-base border-2 border-border p-4 shadow-shadow", tone)}>
      <dt className="flex items-center gap-2 text-sm">
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-1 leading-snug font-heading wrap-anywhere">{value}</dd>
    </div>
  );
}

/** Garis waktu, kabar terbaru di atas. */
function UpdateList({ updates }: { updates: CampaignUpdate[] }) {
  if (updates.length === 0) return <EmptyNote>Belum ada kabar terbaru dari penggalang dana.</EmptyNote>;

  return (
    <ol className="ml-2 space-y-6 border-l-4 border-border pl-6">
      {updates.map((update) => (
        <Reveal as="li" key={update.id} from="left" className="relative">
          <span
            aria-hidden="true"
            className="absolute top-4 -left-9 size-5 rounded-full border-2 border-border bg-highlight"
          />
          <div className="rounded-base border-2 border-border bg-background p-4">
            <p className="text-xs">{formatDate(update.created_at)}</p>
            <h3 className="mt-1 text-lg wrap-anywhere">{update.title}</h3>
            <div className="mt-2">
              <ExpandableText text={update.content} className="text-sm leading-relaxed" />
            </div>
            {update.image && (
              <img
                src={resolveAssetUrl(update.image) ?? ""}
                alt={update.title}
                className="mt-3 max-h-96 max-w-full rounded-base border-2 border-border object-cover"
              />
            )}
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
