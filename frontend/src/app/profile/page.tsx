"use client";

import { Reveal } from "@/components/common/Reveal";
import { FormSkeleton } from "@/components/common/skeletons";
import { ProfileForm } from "@/features/auth/components/ProfileForm";
import { useRequireAuth } from "@/features/auth/useRequireAuth";
import { TierCard } from "@/features/donations/components/TierCard";

export default function ProfilePage() {
  const { user, loading } = useRequireAuth();

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Reveal as="h1" from="left" step={0} className="mb-6 text-3xl">
        Profil Saya
      </Reveal>
      {loading || !user ? (
        <FormSkeleton fields={2} />
      ) : (
        <div className="space-y-6">
          <Reveal>
            <TierCard hidden={user.hide_tier} />
          </Reveal>
          <Reveal>
            <ProfileForm user={user} />
          </Reveal>
        </div>
      )}
    </div>
  );
}
