import { api } from "@/lib/api-client";
import { API_URL } from "@/lib/config";
import type { User } from "@/types";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
  phone: string;
}

export const GOOGLE_LOGIN_URL = `${API_URL}/api/auth/google`;

export const login = (input: LoginInput) => api.post<{ token: string }>("/api/auth/login", input);

export const register = (input: RegisterInput) =>
  api.post<{ token: string }>("/api/auth/register", input);

export const getCurrentUser = () => api.get<{ user: User }>("/api/auth/me").then((res) => res.user);

export const logout = () => api.post("/api/auth/logout");
