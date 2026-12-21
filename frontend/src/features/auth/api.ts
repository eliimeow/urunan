import { api } from "@/lib/api-client";
import { API_URL } from "@/lib/config";
import { toFormData } from "@/lib/form-data";
import { getAppealToken } from "@/lib/token-storage";
import type { SuspensionView, User } from "@/types";

interface LoginInput {
  email: string;
  password: string;
}

interface RegisterInput extends LoginInput {
  name: string;
  phone: string;
}

export const GOOGLE_LOGIN_URL = `${API_URL}/api/auth/google`;

export const login = (input: LoginInput) => api.post<{ token: string }>("/api/auth/login", input);

export const register = (input: RegisterInput) =>
  api.post<{ token: string }>("/api/auth/register", input);

export const getCurrentUser = () => api.get<{ user: User }>("/api/auth/me").then((res) => res.user);

interface UpdateProfileInput {
  name: string;
  avatar: File | null;
  removeAvatar: boolean;
}

export const updateProfile = (input: UpdateProfileInput) =>
  api.post<{ message: string; user: User }>(
    "/api/auth/profile",
    toFormData({
      name: input.name,
      avatar: input.avatar,
      remove_avatar: input.removeAvatar ? "1" : null,
    })
  );

export type PrivacySettings = Pick<User, "hide_name" | "hide_from_leaderboard" | "hide_tier">;

export const updateSettings = (input: Partial<PrivacySettings>) =>
  api.put<{ message: string; user: User }>("/api/auth/settings", input);

export interface PasswordInput {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export const updatePassword = (input: PasswordInput) =>
  api.put<{ message: string; user: User }>("/api/auth/password", input);

export const logout = () => api.post("/api/auth/logout");

/** Memakai token banding dari sessionStorage, bukan token login. */
function requireAppealToken(): string {
  const token = getAppealToken();
  if (!token) throw new Error("Sesi banding berakhir. Silakan masuk lagi.");
  return token;
}

export const getSuspension = () => api.get<SuspensionView>("/api/auth/suspension", requireAppealToken());

export const submitAppeal = (message: string, attachments: File[]) =>
  api.post<{ message: string } & SuspensionView>("/api/auth/appeals", toFormData({ message, attachments }), requireAppealToken());

export const withdrawAppeal = (id: number) =>
  api.delete<{ message: string } & SuspensionView>(`/api/auth/appeals/${id}`, requireAppealToken());
