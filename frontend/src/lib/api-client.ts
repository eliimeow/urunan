import { API_URL } from "./config";
import { getStoredToken } from "./token-storage";

/** Bentuk umum respons untuk aksi yang mengubah data. */
export interface MessageResponse {
  message: string;
}

const GET_TIMEOUT_MS = 20_000;

/** Ambil pesan validasi pertama dari Laravel, lalu `message`, lalu pesan umum. */
function extractErrorMessage(
  data: { message?: string; errors?: Record<string, string[]> },
  status: number
): string {
  const firstError =
    data?.errors && typeof data.errors === "object" ? Object.values(data.errors).flat()[0] : null;
  return firstError || data?.message || `Request gagal (${status})`;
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
  }).catch((error) => {
    throw connectionError(error);
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractErrorMessage(data, res.status));
  }

  return data as T;
}

/** GET yang sedang berjalan. Permintaan yang sama memakai hasilnya, bukan mengirim ulang. */
const pendingGets = new Map<string, Promise<unknown>>();

function get<T>(path: string): Promise<T> {
  const key = `${getStoredToken() ?? ""} ${path}`;
  const pending = pendingGets.get(key);
  if (pending) return pending as Promise<T>;

  const promise = request<T>(path, { signal: AbortSignal.timeout(GET_TIMEOUT_MS) }).finally(() => {
    if (pendingGets.get(key) === promise) pendingGets.delete(key);
  });
  pendingGets.set(key, promise);
  return promise;
}

async function mutate<T>(method: "POST" | "DELETE", path: string, body?: object): Promise<T> {
  try {
    return await request<T>(path, {
      method,
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    });
  } finally {
    // GET yang dimulai sebelum data berubah tidak boleh dipakai untuk memuat ulang
    pendingGets.clear();
  }
}

const post = <T = MessageResponse>(path: string, body?: object) => mutate<T>("POST", path, body);
const del = <T = MessageResponse>(path: string) => mutate<T>("DELETE", path);

/** Klien HTTP ke backend Laravel. Token login disertakan otomatis. */
export const api = { get, post, delete: del };
