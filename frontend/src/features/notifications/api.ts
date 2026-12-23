import { api, type MessageResponse } from "@/lib/api-client";
import { fromPaginator } from "@/lib/pagination";
import type { Page, PageMeta, UserNotification } from "@/types";

interface UnreadCount {
  unread_count: number;
}

export const getNotifications = (page: number): Promise<Page<UserNotification>> =>
  api.get<{ data: UserNotification[] } & PageMeta>(`/api/my/notifications?page=${page}`).then(fromPaginator);

export const getUnreadCount = () =>
  api.get<UnreadCount>("/api/my/notifications/unread-count").then((res) => res.unread_count);

/** Tanpa `id`, semuanya ditandai. */
export const markNotificationsRead = (id?: number) =>
  api.post<MessageResponse & UnreadCount>("/api/my/notifications/read", { id });
