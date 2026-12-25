import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/shared/errors/app-errors";
import type { ApiResponse } from "@/server/dtos/api-response";
import { reportProblem } from "./report-problem";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiResponse<T>>({ ok: true, data, error: null }, { status });
}

function fail(status: number, code: string, fields?: Record<string, string>) {
  return NextResponse.json<ApiResponse<never>>({ ok: false, data: null, error: { code, status, fields } }, { status });
}

/** Runs a Controller body and maps errors to ApiResponse (SDD 5.5). */
export async function handle<T>(body: () => Promise<T>, status = 200) {
  try {
    return ok(await body(), status);
  } catch (error) {
    if (error instanceof AppError) return fail(error.status, error.code, error.fields);
    if (error instanceof ZodError) {
      const fields = Object.fromEntries(error.issues.map((i) => [i.path.join("."), i.message]));
      return fail(400, "MSG02", fields);
    }
    console.error(error);
    await reportProblem(error);
    return fail(500, "ERROR");
  }
}
