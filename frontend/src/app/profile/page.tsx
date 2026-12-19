"use client";

import { Reveal } from "@/components/common/Reveal";
import { FormSkeleton } from "@/components/common/skeletons";
import { ProfileForm } from "@/features/auth/components/ProfileForm";
import { useRequireAuth } from "@/features/auth/useRequireAuth";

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
        <Reveal>
          <ProfileForm user={user} />
        </Reveal>
      )}
    </div>
  );
}
