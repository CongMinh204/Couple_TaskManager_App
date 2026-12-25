import { ingestAddress, isReportFor } from "@/server/http/problem";

const LONGEST = 200_000;

/**
 * POST /api/problems: passes a report of the browser on to Sentry (README, E1). Of the request only the report and the
 * name of the browser go on, neither cookies nor the address of the reader.
 */
export async function POST(request: Request) {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  const address = ingestAddress(dsn);
  if (!address) return new Response(null, { status: 404 });

  const report = await request.text();
  if (report.length > LONGEST || !isReportFor(dsn, report)) return new Response(null, { status: 400 });

  try {
    const answer = await fetch(address, {
      method: "POST",
      headers: {
        "content-type": "application/x-sentry-envelope",
        "user-agent": request.headers.get("user-agent") ?? "",
      },
      body: report,
      signal: AbortSignal.timeout(10_000),
    });
    // "Send less": Sentry in the browser keeps to it.
    const limits = answer.headers.get("x-sentry-rate-limits");
    return new Response(null, { status: answer.status, headers: limits ? { "x-sentry-rate-limits": limits } : {} });
  } catch {
    return new Response(null, { status: 502 });
  }
}
