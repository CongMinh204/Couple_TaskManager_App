/** Wrapper of every API response (SDD 4.3.1). */
export interface ApiError {
  code: string;
  status: number;
  fields?: Record<string, string>;
}

export type ApiResponse<T> = { ok: true; data: T; error: null } | { ok: false; data: null; error: ApiError };
