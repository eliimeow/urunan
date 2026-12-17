import { useCallback, useEffect, useState } from "react";
import { getCategories, getMyCampaigns } from "@/features/campaigns/api";
import { getStudentProfile } from "@/features/students/api";
import { getErrorMessage } from "@/lib/errors";
import type { Campaign, Category, StudentProfile, User } from "@/types";

export function canManageCampaigns(user: User): boolean {
  return user.role === "student" || user.role === "admin";
}

export function useDashboardData(user: User | null) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  /** Hanya true saat pertama kali dimuat, agar isian form tidak hilang saat memuat ulang. */
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const [studentProfile, categoryList] = await Promise.all([getStudentProfile(), getCategories()]);
      setProfile(studentProfile);
      setCategories(categoryList);

      if (canManageCampaigns(user)) {
        setCampaigns(await getMyCampaigns());
      }
    } catch (err) {
      // Data lama tetap ditampilkan
      setError(getErrorMessage(err, "Silakan muat ulang halaman."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { profile, categories, campaigns, loading, error, reload };
}
