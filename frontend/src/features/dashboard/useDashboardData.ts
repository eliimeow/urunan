import { useCallback, useEffect, useState } from "react";
import { getCategories, getMyCampaigns } from "@/features/campaigns/api";
import { getMyDonations } from "@/features/donations/api";
import { getStudentProfile } from "@/features/students/api";
import type { Campaign, Category, Donation, StudentProfile, User } from "@/types";

export function canManageCampaigns(user: User): boolean {
  return user.role === "student" || user.role === "admin";
}

export function useDashboardData(user: User | null) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const reload = useCallback(async () => {
    if (!user) return;
    try {
      const [donationList, studentProfile, categoryList] = await Promise.all([
        getMyDonations(),
        getStudentProfile(),
        getCategories(),
      ]);
      setDonations(donationList);
      setProfile(studentProfile);
      setCategories(categoryList);

      if (canManageCampaigns(user)) {
        setCampaigns(await getMyCampaigns());
      }
    } catch {
      // Data lama tetap ditampilkan bila gagal memuat ulang
    }
  }, [user]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { donations, profile, categories, campaigns, reload };
}
