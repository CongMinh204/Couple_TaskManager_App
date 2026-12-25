/** The proxy writes the method and the path of each request into this header, for the report of an error. */
export const PLACE_HEADER = "x-place";

/**
 * Supabase answers with a plain object instead of an Error, and Sentry would only tell the names of its fields. The
 * new error has no stack: it would lead to this file, and with it Sentry would take all of them for the same one.
 */
export function asError(problem: unknown): unknown {
  if (problem instanceof Error || typeof problem !== "object" || problem === null) return problem;
  const { message } = problem as { message?: unknown };
  if (typeof message !== "string") return problem;
  const error = new Error(message);
  error.name = "DatabaseError";
  error.stack = undefined;
  return error;
}

/** The code of an error of the database ("23505") or of an answer (403), for a tag of the report. */
export function codeOf(problem: unknown): string | undefined {
  if (typeof problem !== "object" || problem === null) return undefined;
  const { code, statusCode, status } = problem as Record<string, unknown>;
  const found = [code, statusCode, status].map((value) => String(value ?? "")).find(Boolean);
  return found && /^[\w.-]{1,40}$/.test(found) ? found : undefined;
}

/** Where Sentry takes reports: "https://key@host/12" is the address of project 12. */
export function ingestAddress(dsn: string | undefined): string | undefined {
  const [, scheme, key, host, project] = dsn?.match(/^(https?):\/\/(\w+)@([\w.:-]+)\/(\d+)$/) ?? [];
  return project && `${scheme}://${host}/api/${project}/envelope/?sentry_version=7&sentry_key=${key}`;
}

/** The first line of a report names the project it is for. Only our own is passed on. */
export function isReportFor(dsn: string | undefined, report: string): boolean {
  try {
    return Boolean(dsn) && JSON.parse(report.slice(0, report.indexOf("\n"))).dsn === dsn;
  } catch {
    return false;
  }
}
