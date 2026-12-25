import type { Instrumentation } from "next";

/** Next.js calls this for an error that no code of ours has caught: in a page, a route or the proxy (README, E1). */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { sendProblem } = await import("@/server/http/report-problem");
  await sendProblem(error, `${request.method} ${context.routePath}`);
};
