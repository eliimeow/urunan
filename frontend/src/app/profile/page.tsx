"use client";

import Link from "next/link";
import { Blob, Sparkle, Underlined } from "@/components/common/Decor";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { Reveal } from "@/components/common/Reveal";
import { ProfileSkeleton } from "@/components/common/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { MemberCard } from "@/features/auth/components/MemberCard";
import { ProfileForm } from "@/features/auth/components/ProfileForm";
import { useProfileForm } from "@/features/auth/useProfileForm";
import { useRequireAuth } from "@/features/auth/useRequireAuth";
import { getMyTier } from "@/features/donations/api";
import { TierCard } from "@/features/donations/components/TierCard";
import { useLoad } from "@/hooks/useLoad";
import type { User } from "@/types";

export default function ProfilePage() {
  const { user, loading } = useRequireAuth();

  return loading || !user ? <ProfileSkeleton /> : <Profile user={user} />;
}

function Profile({ user }: { user: User }) {
  const form = useProfileForm(user);
  const tier = useLoad(getMyTier);

  return (
    <div>
      <section className="relative isolate overflow-clip border-b-4 border-border bg-main bg-grid">
        <div aria-hidden="true" className="absolute -bottom-28 -left-32 -z-10 hidden decor-parallax min-[1400px]:block">
          <Blob className="size-72 text-highlight" />
        </div>

        <div className="mx-auto grid max-w-5xl items-center gap-x-12 gap-y-8 px-4 pt-10 pb-12 lg:grid-cols-[1fr_18rem] lg:pt-0">
          <div className="text-center lg:pt-12 lg:text-left">
            <Reveal as="h1" from="left" step={0} className="text-4xl tracking-tight md:text-5xl">
              <span className="relative inline-block">
                Profil <Underlined className="text-warning">Saya</Underlined>
                <Sparkle className="absolute -top-5 -right-10 size-8 decor-twinkle text-warning" />
              </span>
            </Reveal>
            <Reveal as="p" from="left" step={1} className="mx-auto mt-8 max-w-md lg:mx-0">
              Ini kartu anggota Anda. Ganti foto atau nama di bawah, dan lihat kartunya langsung berubah.
            </Reveal>
            <Reveal from="left" step={2} className="mt-6 flex flex-wrap justify-center gap-4 lg:justify-start">
              <Link href="/dashboard?tab=donations" className={buttonVariants({ className: "bg-warning" })}>
                Lihat Donasi Saya
              </Link>
              <Link href="/dashboard?tab=account" className={buttonVariants({ variant: "neutral" })}>
                Atur Akun
              </Link>
            </Reveal>
          </div>

          {/* key: kartu dijatuhkan lagi setelah perubahannya tersimpan */}
          <MemberCard
            key={`${user.name}|${user.avatar}`}
            user={user}
            name={form.name}
            avatar={form.shownAvatar}
            tier={tier.data?.tier}
            unsaved={form.changed}
          />
        </div>
      </section>

      <div className="relative isolate">
        <PageBackdrop />
        <div className="mx-auto grid max-w-5xl items-start gap-6 px-4 pt-10 pb-32 lg:grid-cols-2">
          <Reveal from="left" className="min-w-0">
            <ProfileForm email={user.email} form={form} />
          </Reveal>
          <Reveal from="right" className="min-w-0">
            <TierCard {...tier} hidden={user.hide_tier} />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
