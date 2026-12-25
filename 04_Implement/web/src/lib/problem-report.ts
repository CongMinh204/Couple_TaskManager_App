import type { Breadcrumb, ErrorEvent, ExhaustiveDataCollection, Exception, StackFrame } from "@sentry/nextjs";

/**
 * What a report to Sentry holds (README, E2): the error, its place in the code, the page and the browser. A report is
 * built anew from what is named here, so nothing else leaves the app: no names of tasks, no e-mail addresses, nothing
 * typed or pressed. Used in the browser and on the server.
 */

const UUID = /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi;

/** "/tasks/2f1c…?date=2026-12-25#settings" is "/tasks/:id". */
export const cleanAddress = (address: string) => address.replace(/[?#][^]*$/, "").replace(UUID, ":id");

/** A word of the code ("tasks_title_check") may stay in quotation marks, a text ("Học bài") may not. */
const quoted = (mark: string) => (whole: string, text: string) =>
  /^[A-Za-z_$][\w$.:/-]*$/.test(text) ? whole : `${mark}…${mark}`;

/** The message of an error without what people wrote. */
export function cleanText(text: string): string {
  if (/is not valid JSON/.test(text)) return "… is not valid JSON"; // The browser quotes the answer in it.
  return text
    .slice(0, 2000)
    .replace(/(https?:\/\/[^\s?#"'<>]+)[?#][^\s"'<>]*/g, "$1")
    .replace(UUID, "[id]")
    .replace(/[^\s"'<>()=:,;]+@[^\s"'<>()=,;]+/g, "[email]")
    .replace(/\beyJ[\w.-]+|\b(?=[\w-]*\d)[\w-]{32,}\b/g, "[key]")
    .replace(/: "[^]*"/g, ': "…"') // Postgres: invalid input syntax for type date: "…"
    .replace(/"([^"]*)"/g, quoted('"'))
    .replace(/(?<!\w)'([^']*)'(?!\w)/g, quoted("'"))
    .replace(/“[^”]*”/g, "“…”")
    .slice(0, 300);
}

const cleanFrame = (frame: StackFrame): StackFrame => ({
  function: frame.function,
  module: frame.module,
  filename: frame.filename && cleanAddress(frame.filename),
  abs_path: frame.abs_path && cleanAddress(frame.abs_path),
  lineno: frame.lineno,
  colno: frame.colno,
  in_app: frame.in_app,
  platform: frame.platform,
});

const cleanException = ({ type, value, mechanism, stacktrace }: Exception): Exception => ({
  type,
  value: value && cleanText(value),
  mechanism: mechanism && {
    type: mechanism.type,
    handled: mechanism.handled,
    exception_id: mechanism.exception_id,
    parent_id: mechanism.parent_id,
    source: mechanism.source,
  },
  stacktrace: stacktrace && { frames: stacktrace.frames?.map(cleanFrame) },
});

/** Of what happened before: which screens were opened, and what the server answered. */
function cleanStep({ category, timestamp, level, data = {} }: Breadcrumb): Breadcrumb[] {
  const address = (value: unknown) => (typeof value === "string" ? cleanAddress(value) : undefined);
  if (category === "navigation") {
    return [{ category, timestamp, data: { from: address(data.from), to: address(data.to) } }];
  }
  if (category === "fetch") {
    const { method, url, status_code } = data;
    return [{ type: "http", category, timestamp, level, data: { method, url: address(url), status_code } }];
  }
  return [];
}

export function cleanReport(event: ErrorEvent): ErrorEvent {
  const { exception, message, request, debug_meta, contexts } = event;
  const browser = request?.headers?.["User-Agent"];
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    sdk: event.sdk,
    tags: event.tags,
    fingerprint: event.fingerprint,
    message: message && cleanText(message),
    exception: exception && { values: exception.values?.map(cleanException) },
    // Which source map belongs to which file: with it Sentry shows the lines of src/.
    debug_meta: debug_meta && {
      images: debug_meta.images?.map((image) =>
        "code_file" in image && image.code_file ? { ...image, code_file: cleanAddress(image.code_file) } : image,
      ),
    },
    request: request?.url
      ? { url: cleanAddress(request.url), headers: browser ? { "User-Agent": browser } : undefined }
      : undefined,
    contexts: { trace: contexts?.trace, runtime: contexts?.runtime },
    breadcrumbs: event.breadcrumbs?.flatMap(cleanStep),
  };
}

const HOUR = 3_600_000;

/**
 * Lets the same error through once an hour, and no more than 20 of them: the free plan takes 5,000 a month, and a job
 * that fails every minute would use them up in four days.
 */
export function createGate(now: () => number = Date.now) {
  const seen = new Map<string, number>();
  return (what: string): boolean => {
    const time = now();
    for (const [key, at] of seen) if (time - at >= HOUR) seen.delete(key);
    if (seen.has(what) || seen.size >= 20) return false;
    seen.set(what, time);
    return true;
  };
}

function nameOf({ exception, message, tags }: ErrorEvent): string {
  const errors = exception?.values?.map(({ type, value, stacktrace }) => {
    const place = stacktrace?.frames?.at(-1);
    return [type, value, place?.filename, place?.lineno, place?.colno].join(" ");
  });
  return [tags?.place, message, ...(errors ?? [])].join("\n");
}

/** The settings both sides share. `expected` is asked first: those errors are none. */
export function reportOptions(expected: (error: unknown) => boolean = () => false) {
  const letThrough = createGate();
  return {
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    release: process.env.NEXT_PUBLIC_RELEASE || undefined,
    environment: process.env.NEXT_PUBLIC_DEPLOYMENT,
    // Each side names the few parts it needs. Most of the others watch what people do.
    defaultIntegrations: false as const,
    sendClientReports: false,
    // The second lock: cleanReport() would drop all of this too. An update of Sentry that collects something new
    // stops the build here, until it is decided.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: { allow: ["user-agent"] }, response: false },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    } satisfies ExhaustiveDataCollection,
    beforeSend(event: ErrorEvent, hint: { originalException?: unknown }) {
      if (expected(hint.originalException)) return null;
      const report = cleanReport(event);
      return letThrough(nameOf(report)) ? report : null;
    },
  };
}
