import { API_URL } from "./config";
import { getStoredToken } from "./token-storage";

/** Bentuk umum respons untuk aksi yang mengubah data. */
export interface MessageResponse {
  message: string;
}

/** Ambil pesan validasi pertama dari Laravel, lalu `message`, lalu pesan umum. */
function extractErrorMessage(
  data: { message?: string; errors?: Record<string, string[]> },
  status: number
): string {
  const firstError =
    data?.errors && typeof data.errors === "object" ? Object.values(data.errors).flat()[0] : null;
  return firstError || data?.message || `Request gagal (${status})`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractErrorMessage(data, res.status));
  }

  return data as T;
}

/** Klien HTTP ke backend Laravel. Token login disertakan otomatis. */
export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T = MessageResponse>(path: string, body?: object) =>
    request<T>(path, {
      method: "POST",
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    }),
};
