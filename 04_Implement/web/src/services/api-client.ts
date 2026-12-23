import type { ApiError, ApiResponse } from "@/server/dtos/api-response";

export class ApiClientError extends Error {
  constructor(readonly error: ApiError) {
    super(error.code);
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
  const res = await fetch(path, {
    ...rest,
    headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...rest.headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (res.status === 401) {
    // Session gone: a full load drops all cached state of the signed-out user.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
  if (!body || !body.ok) {
    throw new ApiClientError(body?.error ?? { code: "ERROR", status: res.status });
  }
  return body.data;
}
