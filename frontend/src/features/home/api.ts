import { api } from "@/lib/api-client";
import type { HomeData } from "@/types";

export const getHome = () => api.get<HomeData>("/api/home");
