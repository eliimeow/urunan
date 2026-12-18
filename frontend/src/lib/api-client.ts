import { API_URL } from "./config";
import { ApiError } from "./errors";
import { getStoredToken, setStoredToken } from "./token-storage";

/** Bentuk umum respons untuk aksi yang mengubah data. */
export interface MessageResponse {
  message: string;
}

const GET_TIMEOUT_MS = 20_000;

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
      : "Tidak dapat terhubung ke server. Pastikan backend berjalan."
  );
}

/** Hapus token yang sudah mati dan arahkan ke halaman masuk, lalu kembali ke halaman semula. */
function endExpiredSession(): void {
  if (typeof window === "undefined") return;
  setStoredToken(null);
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.assign(`/login?next=${next}`);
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
  if (res.status === 401 && token && !tokenOverride && !path.startsWith("/api/auth/login")) {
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
