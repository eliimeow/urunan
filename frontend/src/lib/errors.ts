/** Respons gagal dari backend. `fieldErrors` berisi pesan pertama tiap kolom yang tidak valid. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
    /** Body respons mentah, untuk data tambahan seperti `code` dan `appeal_token`. */
    readonly data: Record<string, unknown> = {}
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
