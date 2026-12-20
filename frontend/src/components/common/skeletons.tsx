import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Kerangka pengganti isi halaman selama data pertama kali dimuat. Bentuknya meniru halaman aslinya. */

function Busy({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  );
}

function Lines({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={cn("h-4", i === count - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

export function CampaignCardSkeleton() {
  return (
    <Card className="h-full gap-0 overflow-hidden py-0">
      <Skeleton className="h-36 w-full sm:h-44 rounded-none border-0 border-b-2" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-6 w-5/6" />
        <Lines count={2} />
        <Skeleton className="mt-4 h-4 w-full" />
        <div className="flex justify-between">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-10 w-1/4" />
        </div>
        <Skeleton className="h-9 w-full" />
      </div>
    </Card>
  );
}

/** Hero landing page, di atas latar hijaunya. */
export function HeroSkeleton() {
  return (
    <Busy label="Memuat sorotan" className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 lg:min-h-170 lg:grid-cols-[1.15fr_1fr]">
      <div className="space-y-5">
        <Skeleton className="h-7 w-64 max-w-full" />
        <Skeleton className="h-12 w-full md:h-16" />
        <Skeleton className="h-12 w-2/3 md:h-16" />
        <Lines count={3} className="max-w-xl" />
        <div className="flex gap-4">
          <Skeleton className="h-11 w-40" />
          <Skeleton className="h-11 w-36" />
        </div>
      </div>
      <CampaignCardSkeleton />
    </Busy>
  );
}

export function CampaignGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Busy label="Memuat kampanye" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <CampaignCardSkeleton key={i} />
      ))}
    </Busy>
  );
}

/** Daftar baris, untuk riwayat donasi dan daftar di panel. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Busy label="Memuat data" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i}>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="w-2/3 space-y-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <Skeleton className="h-8 w-20" />
          </CardContent>
        </Card>
      ))}
    </Busy>
  );
}

export function LeaderboardSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Busy label="Memuat peringkat" className="space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i} className="flex-row gap-0 overflow-hidden py-0">
          <Skeleton className="w-14 shrink-0 rounded-none border-0 border-r-2 sm:w-20" />
          <div className="min-w-0 flex-1 space-y-3 p-3 sm:px-5 sm:py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="w-full space-y-2 sm:w-1/2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
              </div>
              <Skeleton className="h-7 w-32" />
            </div>
            <Skeleton className="h-4 w-full" />
          </div>
        </Card>
      ))}
    </Busy>
  );
}

export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <Busy label="Memuat form">
      <Card>
        <CardContent className="space-y-5">
          <Skeleton className="h-7 w-1/3" />
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
          <Skeleton className="h-10 w-32" />
        </CardContent>
      </Card>
    </Busy>
  );
}

export function CampaignDetailSkeleton() {
  return (
    <Busy label="Memuat kampanye">
      <div className="border-b-4 border-border bg-main bg-grid">
        <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-10 px-4 pt-6 pb-12 lg:grid-cols-[1.15fr_1fr] lg:pb-16">
          <div className="space-y-5">
            <Skeleton className="h-9 w-44" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-14 w-full max-w-xl" />
            <Skeleton className="h-20 w-full max-w-md" />
            <Skeleton className="h-9 w-64" />
          </div>
          <Skeleton className="mx-auto aspect-5/4 w-full max-w-sm lg:max-w-lg" />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 pt-10 pb-32 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-96 w-full lg:col-start-2 lg:row-start-1" />
        <Card className="lg:col-start-1 lg:row-start-1">
          <CardContent className="space-y-5">
            <Skeleton className="h-11 w-2/3" />
            <Lines count={6} />
          </CardContent>
        </Card>
      </div>
    </Busy>
  );
}

export function DonationFormSkeleton() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <FormSkeleton fields={2} />
        <FormSkeleton fields={4} />
      </div>
      <FormSkeleton fields={2} />
    </div>
  );
}

export function DonateSkeleton() {
  return (
    <Busy label="Memuat kampanye">
      <div className="border-b-4 border-border bg-highlight bg-grid">
        <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 pt-6 pb-10 md:grid-cols-[1.2fr_1fr] md:pb-14">
          <div className="space-y-6">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-52 w-full" />
          </div>
          <Skeleton className="hidden aspect-4/3 w-full md:block" />
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pt-10 pb-32">
        <DonationFormSkeleton />
      </div>
    </Busy>
  );
}

export function ProfileSkeleton() {
  return (
    <Busy label="Memuat profil">
      <div className="border-b-4 border-border bg-main bg-grid">
        <div className="mx-auto grid max-w-5xl items-center gap-x-12 gap-y-8 px-4 py-12 lg:grid-cols-[1fr_18rem]">
          <div className="space-y-5">
            <Skeleton className="mx-auto h-12 w-64 max-w-full lg:mx-0" />
            <Lines count={2} className="mx-auto max-w-md lg:mx-0" />
          </div>
          <Skeleton className="mx-auto h-96 w-full max-w-72" />
        </div>
      </div>
      <div className="mx-auto grid max-w-5xl items-start gap-6 px-4 pt-10 pb-32 lg:grid-cols-2">
        <FormSkeleton fields={3} />
        <FormSkeleton fields={1} />
      </div>
    </Busy>
  );
}

export function FundraiserSkeleton() {
  return (
    <Busy label="Memuat profil" className="mx-auto max-w-6xl px-4 py-8">
      <Card>
        <CardContent className="flex items-center gap-5">
          <Skeleton className="size-20 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-7 w-1/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </CardContent>
      </Card>
      <Skeleton className="mt-10 mb-4 h-7 w-32" />
      <CampaignGridSkeleton count={3} />
    </Busy>
  );
}

/** Seukuran ThankYouCardView. */
export function ThankYouCardSkeleton({ className }: { className?: string }) {
  return (
    <Busy label="Memuat kartu">
      <Skeleton className={cn("aspect-[360/590] w-full", className)} />
    </Busy>
  );
}

export function DonationStatusSkeleton() {
  return (
    <Busy label="Memuat status donasi">
      <div className="border-b-4 border-border bg-warning bg-grid">
        <div className="mx-auto max-w-5xl px-4 pt-6 pb-10">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="mt-6 h-10 w-3/4 max-w-md" />
          <Skeleton className="mt-4 h-12 w-48" />
          <Skeleton className="mt-8 h-36 w-full" />
        </div>
      </div>
      <div className="mx-auto grid max-w-5xl items-start gap-6 px-4 pt-10 pb-32 lg:grid-cols-[1fr_20rem]">
        <FormSkeleton fields={4} />
        <FormSkeleton fields={3} />
      </div>
    </Busy>
  );
}

/** Halaman dengan sidebar (dashboard dan admin). */
export function PanelSkeleton() {
  return (
    <Busy label="Memuat halaman" className="mx-auto flex max-w-6xl gap-6 px-4 py-8">
      <div className="hidden w-60 shrink-0 space-y-3 md:block">
        <Skeleton className="h-8 w-2/3" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
      <div className="min-w-0 flex-1 space-y-4">
        <Skeleton className="h-9 w-1/2" />
        <ListSkeleton rows={3} />
      </div>
    </Busy>
  );
}

export function AuthFormSkeleton() {
  return (
    <div className="bg-main bg-grid">
      <div className="mx-auto grid min-h-[calc(100vh-68px)] max-w-6xl content-center items-center gap-x-16 gap-y-8 px-4 py-14 lg:grid-cols-2">
        <div className="space-y-4">
          <Skeleton className="mx-auto h-12 w-3/4 lg:mx-0" />
          <Skeleton className="mx-auto h-5 w-1/2 lg:mx-0" />
        </div>
        <div className="mx-auto w-full max-w-md">
          <FormSkeleton fields={2} />
        </div>
      </div>
    </div>
  );
}
