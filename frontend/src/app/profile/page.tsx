"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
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
      <h1 className="mb-6 text-3xl">Profil Saya</h1>
      {loading || !user ? <FormSkeleton fields={2} /> : <ProfileForm user={user} />}
    </div>
  );
}
