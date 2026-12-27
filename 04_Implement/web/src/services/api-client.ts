import { reach } from "@/lib/connection";
import type { ApiError, ApiResponse } from "@/server/dtos/api-response";

export class ApiClientError extends Error {
  /** `answered` is false when the server broke off, for instance at its time limit: then it has reported nothing. */
  constructor(
    readonly error: ApiError,
    readonly answered = true,
  ) {
    super(answered ? error.code : `no answer, status ${error.status}`);
  }
}

/** "?a=1&b=2" without the empty values. */
export function queryString(params: Record<string, string | undefined>): string {
  const s = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString();
  return s ? `?${s}` : "";
}

/** Calls an /api route and unwraps ApiResponse<T> (SDD 1.2.1, services/ApiClient). */
export async function api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await reach(path, {
    ...rest,
    headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...rest.headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (res.status === 401) {
    // Session gone: a full load drops all cached state of the signed-out user. The cookie goes first: its token can
    // still look good to the proxy (an account deleted since), which would send /login straight back here, for ever.
    await fetch("/api/auth/sign-out", { method: "POST" }).catch(() => undefined);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
  if (!body || !body.ok) {
    throw new ApiClientError(body?.error ?? { code: "ERROR", status: res.status }, Boolean(body));
  }
  return body.data;
}
