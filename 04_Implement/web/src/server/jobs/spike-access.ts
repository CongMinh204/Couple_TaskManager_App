import "server-only";
import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/shared/config/server-env";

/**
 * Spike endpoints (phase 0 only) are protected by SPIKE_ACCESS_CODE, since
 * sign-in does not exist yet. Without the variable they are disabled.
 */
export function isSpikeAllowed(code: unknown): boolean {
  const expected = serverEnv().SPIKE_ACCESS_CODE;
  if (!expected || typeof code !== "string") return false;
  const a = Buffer.from(code);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
