"use client";

import { useRouter } from "next/navigation";

/**
 * Closes a form. It opens over the screen it was called from (route slot `@modal`) and goes back to it. When
 * the address itself was loaded there is nothing to go back to: `fallback` is shown instead.
 */
export function useLeave(fallback?: string) {
  const router = useRouter();
  return () => (fallback ? router.replace(fallback) : router.back());
}
