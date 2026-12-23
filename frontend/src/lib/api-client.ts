import { API_URL } from "./config";
import { ApiError } from "./errors";
import { currentPath, loginHref } from "./login-redirect";
import { saveBlob } from "./save-blob";
import { getStoredToken, setStoredToken } from "./token-storage";

/** Bentuk umum respons untuk aksi yang mengubah data. */
export interface MessageResponse {
  message: string;
}

/**
 * Salah password, dan pemeriksaan di latar belakang: halaman publik tetap bisa dibuka walau sesinya habis,
 * jadi pengguna tidak boleh tiba-tiba dipindahkan ke halaman masuk.
 */
const HANDLES_OWN_401 = ["/api/auth/login", "/api/auth/me", "/api/my/notifications/unread-count"];

const GET_TIMEOUT_MS = 20_000;
const DOWNLOAD_TIMEOUT_MS = 120_000;

/** Pesannya: validasi pertama dari Laravel, lalu `message`, lalu pesan umum. */
function toApiError(
  data: { message?: string; errors?: Record<string, string[]> } & Record<string, unknown>,
  status: number
): ApiError {
  const fieldErrors = Object.fromEntries(
    Object.entries(data?.errors ?? {}).map(([field, messages]) => [field, messages[0]])
  );
  // 502 dikirim sengaja oleh backend dengan pesan yang jelas; 5xx lain berisi detail teknis
  if (status >= 500 && status !== 502) {
    return new ApiError("Server sedang bermasalah. Silakan coba lagi nanti.", status);
  }

  const firstError = Object.values(fieldErrors)[0];
  return new ApiError(firstError || data?.message || `Request gagal (${status})`, status, fieldErrors, data ?? {});
}

/** `fetch` gagal tanpa respons: server mati, terputus, atau melewati batas waktu. */
function connectionError(error: unknown): Error {
  const timedOut = error instanceof DOMException && error.name === "TimeoutError";
  return new Error(
    timedOut
      ? "Server terlalu lama merespons. Silakan coba lagi."
      : "Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi."
  );
}

/** Hapus token yang sudah mati dan arahkan ke halaman masuk, lalu kembali ke halaman semula. */
function endExpiredSession(): void {
  if (typeof window === "undefined") return;
  setStoredToken(null);
  window.location.assign(loginHref(currentPath()));
}

async function request<T>(path: string, options: RequestInit = {}, tokenOverride?: string): Promise<T> {
  const token = tokenOverride ?? getStoredToken();
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).catch((error) => {
    throw connectionError(error);
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token && !tokenOverride && !HANDLES_OWN_401.includes(path)) {
    // Token login sudah tidak berlaku (kedaluwarsa atau dicabut): bersihkan dan minta masuk lagi
    endExpiredSession();
  }
  if (!res.ok) {
    throw toApiError(data, res.status);
  }

  return data as T;
}

/** GET yang sedang berjalan. Permintaan yang sama memakai hasilnya, bukan mengirim ulang. */
const pendingGets = new Map<string, Promise<unknown>>();

function get<T>(path: string, token?: string): Promise<T> {
  const key = `${token ?? getStoredToken() ?? ""} ${path}`;
  const pending = pendingGets.get(key);
  if (pending) return pending as Promise<T>;

  const promise = request<T>(path, { signal: AbortSignal.timeout(GET_TIMEOUT_MS) }, token).finally(() => {
    if (pendingGets.get(key) === promise) pendingGets.delete(key);
  });
  pendingGets.set(key, promise);
  return promise;
}

/** Unduh file dari endpoint yang butuh token. */
async function fetchFile(path: string): Promise<Blob> {
  const token = getStoredToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  }).catch((error) => {
    throw connectionError(error);
  });
  if (!res.ok) {
    if (res.status === 401) endExpiredSession();
    throw toApiError(await res.json().catch(() => ({})), res.status);
  }
  return res.blob().catch((error) => {
    throw connectionError(error);
  });
}

/** Simpan file privat ke folder unduhan pengguna. */
export async function downloadPrivateFile(path: string, filename: string): Promise<void> {
  saveBlob(await fetchFile(path), filename);
}

/**
 * Buka file privat di tab baru. Endpoint-nya butuh token, jadi tidak bisa memakai tautan biasa.
 * Tab dibuka sebelum mengunduh agar tidak diblokir browser sebagai pop-up.
 */
export async function openPrivateFile(path: string): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const blob = await fetchFile(path);
    if (!tab) throw new Error("Browser memblokir tab baru. Izinkan pop-up untuk situs ini.");

    const url = URL.createObjectURL(blob);
    tab.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

async function mutate<T>(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  body?: object,
  token?: string
): Promise<T> {
  try {
    return await request<T>(
      path,
      {
        method,
        body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
      },
      token
    );
  } finally {
    // GET yang dimulai sebelum data berubah tidak boleh dipakai untuk memuat ulang
    pendingGets.clear();
  }
}

const post = <T = MessageResponse>(path: string, body?: object, token?: string) =>
  mutate<T>("POST", path, body, token);
const put = <T = MessageResponse>(path: string, body?: object) => mutate<T>("PUT", path, body);
const del = <T = MessageResponse>(path: string, token?: string) => mutate<T>("DELETE", path, undefined, token);

/** Klien HTTP ke backend Laravel. Token login disertakan otomatis. */
export const api = { get, post, put, delete: del };
