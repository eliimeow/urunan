const TOKEN_KEY = "urunan_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

const APPEAL_TOKEN_KEY = "urunan_appeal_token";

/**
 * Token khusus banding untuk akun yang disuspend. Disimpan di sessionStorage (hilang saat tab
 * ditutup) dan terpisah dari token login, karena tidak boleh dianggap sebagai sesi masuk.
 */
export function getAppealToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(APPEAL_TOKEN_KEY);
}

export function setAppealToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    sessionStorage.setItem(APPEAL_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(APPEAL_TOKEN_KEY);
  }
}
