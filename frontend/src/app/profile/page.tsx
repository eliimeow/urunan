"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Reveal } from "@/components/common/Reveal";
import { FormSkeleton } from "@/components/common/skeletons";
import { useAuth } from "@/features/auth/AuthProvider";
import { ProfileForm } from "@/features/auth/components/ProfileForm";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/profile");
  }, [loading, user, router]);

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
