import {
  breadcrumbsIntegration,
  BrowserClient,
  captureException,
  dedupeIntegration,
  defaultStackParser,
  eventFiltersIntegration,
  globalHandlersIntegration,
  httpContextIntegration,
  linkedErrorsIntegration,
  makeFetchTransport,
  setCurrentClient,
} from "@sentry/nextjs";
import { reportOptions } from "./problem-report";

/**
 * Its own file, because it brings Sentry with it: only report-problem.ts loads it. The usual init() would bring the
 * parts that measure pages too, and be twice as large.
 */
export function startSentry(expected: (error: unknown) => boolean) {
  const client = new BrowserClient({
    ...reportOptions(expected),
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    // Through our own server: ad blockers stop the address of Sentry, and Sentry never sees that of the reader.
    tunnel: "/api/problems",
    denyUrls: [/^[a-z-]+-extension:/],
    integrations: [
      globalHandlersIntegration(),
      linkedErrorsIntegration(),
      dedupeIntegration(),
      eventFiltersIntegration(),
      httpContextIntegration(),
      breadcrumbsIntegration({ dom: false, xhr: false, sentry: false }),
    ],
  });
  setCurrentClient(client);
  client.init();
  return (error: unknown) => void captureException(error);
}
