import { ApiClientError } from "@/services/api-client";
import { isOffline } from "./connection";

/**
 * Errors in the browser go to Sentry (README, E1). Sentry itself is loaded once the page has nothing else to do, so
 * that no screen opens later because of it; errors from before that wait here.
 */

const WAITING = 10;

const waiting: unknown[] = [];
let send: ((error: unknown) => void) | undefined;
let loading = false;

/** Google's renderer, which reads the public page, refuses to register a service worker: `Error("Rejected")`. */
const isRefusedWorker = (error: unknown) =>
  error instanceof Error && error.message === "Rejected" && /serviceWorker(Container)?\.register/i.test(error.stack ?? "");

/**
 * What is no fault of the code: a refusal of our own server, which reports its errors itself, a lost network, a crawler
 * that takes no service worker, and a change of screen that the browser dropped because the page was hidden.
 */
export function isExpected(error: unknown): boolean {
  if (isOffline() || navigator.onLine === false) return true;
  if (error instanceof ApiClientError) return error.answered;
  if (error instanceof DOMException) {
    if (error.name === "InvalidStateError") return /transition was aborted/i.test(error.message);
    return error.name === "AbortError" || error.name === "TimeoutError";
  }
  if (isRefusedWorker(error)) return true;
  return error instanceof TypeError && /failed to fetch|load failed|networkerror/i.test(error.message);
}

async function load() {
  if (loading) return;
  loading = true;
  try {
    const { startSentry } = await import("./sentry-browser");
    send = startSentry(isExpected);
    window.removeEventListener("error", keepError);
    window.removeEventListener("unhandledrejection", keepRejection);
    waiting.splice(0).forEach(send);
  } catch {
    loading = false; // No network: the next error tries again.
  }
}

/** Reports an error that the code has caught, such as one while data was read. */
export function reportProblem(error: unknown) {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN || isExpected(error)) return;
  if (send) return send(error);
  if (waiting.length < WAITING) waiting.push(error);
  void load();
}

const keepError = (event: ErrorEvent) => reportProblem(event.error ?? event.message);
const keepRejection = (event: PromiseRejectionEvent) => reportProblem(event.reason);

/** Called before the page starts. Without the address of Sentry (on a computer, in the tests) nothing is reported. */
export function startReporting() {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  window.addEventListener("error", keepError);
  window.addEventListener("unhandledrejection", keepRejection);
  const later = () => setTimeout(load, 3000);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}
