import "server-only";
import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/shared/config/server-env";

/** Checks "Authorization: Bearer <JOB_SECRET>" in constant time (SDD 1.1, pg_net call). */
export function isAuthorizedJob(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${serverEnv().JOB_SECRET}`;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
