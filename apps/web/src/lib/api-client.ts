import type { ApiError } from "@tyf/shared";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: ApiError["error"] };

/** Picks the server-side (private network) or browser API base URL. */
function baseUrl(): string {
  const url = typeof window === "undefined" ? process.env.API_URL : process.env.NEXT_PUBLIC_API_URL;
  return url ?? "http://localhost:4000";
}

/** Calls the REST API with the session cookie and returns data or the standard error body. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${baseUrl()}${path}`, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...init.headers },
    });
    const body = res.status === 204 ? undefined : await res.json();
    if (res.ok) return { ok: true, data: body as T };
    return { ok: false, status: res.status, error: (body as ApiError).error };
  } catch {
    return {
      ok: false,
      status: 0,
      error: { code: "INTERNAL", message: "Can't reach the server. Try again." },
    };
  }
}
