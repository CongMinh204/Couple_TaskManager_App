import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import { cleanAddress, reportOptions } from "@/lib/problem-report";
import { asError, codeOf, PLACE_HEADER } from "./problem";

/** Sentry takes 0.3 seconds to load, so only the first error does it, and never the start of the server. */
async function openSentry() {
  const { defaultStackParser, linkedErrorsIntegration, makeNodeTransport, NodeClient, Scope } = await import(
    "@sentry/nextjs"
  );
  const client = new NodeClient({
    ...reportOptions(),
    transport: makeNodeTransport,
    stackParser: defaultStackParser,
    integrations: [linkedErrorsIntegration()],
    includeServerName: false,
    enableRuntimeChannelInjection: false,
  });
  const scope = new Scope();
  scope.setClient(client);
  client.init();
  return { client, scope };
}

let sentry: ReturnType<typeof openSentry> | undefined;

/** Sends an error to Sentry and waits until it is there. It never throws: a lost report must not break anything. */
export async function sendProblem(error: unknown, place?: string) {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  try {
    const { client, scope } = await (sentry ??= openSentry());
    const where = place && cleanAddress(place);
    scope.captureException(asError(error), {
      captureContext: {
        level: "error",
        tags: { place: where, code: codeOf(error) },
        // Errors of the database look alike everywhere: each route is a case of its own.
        fingerprint: ["{{ default }}", where ?? ""],
      },
    });
    await client.flush(3000);
  } catch (failure) {
    console.error("no report was sent", failure);
  }
}

/** Sends an error that the code has caught to Sentry, once the answer has left. */
export async function reportProblem(error: unknown) {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  const place = (await headers()).get(PLACE_HEADER) ?? undefined;
  after(() => sendProblem(error, place));
}
