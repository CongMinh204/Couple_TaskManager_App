import { describe, expect, it } from "vitest";
import { asError, codeOf, ingestAddress, isReportFor } from "./problem";

describe("asError", () => {
  it("makes an error of what the database answers, without its details", () => {
    const error = asError({ code: "23505", message: "duplicate key", details: "Key (name)=(Học bài) already exists." });
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({ name: "DatabaseError", message: "duplicate key", stack: undefined });
    expect(Object.values(error as object)).not.toContain("Key (name)=(Học bài) already exists.");
  });

  it("leaves everything else as it is", () => {
    const error = new TypeError("x");
    expect([asError(error), asError("x"), asError(null)]).toEqual([error, "x", null]);
  });
});

describe("codeOf", () => {
  it.each([
    [{ code: "23505" }, "23505"],
    [{ code: "", status: 503 }, "503"],
    [{ statusCode: 403 }, "403"],
    [{ code: "a text, not a code" }, undefined],
    [{}, undefined],
    ["x", undefined],
    [null, undefined],
  ])("%j", (problem, code) => expect(codeOf(problem)).toBe(code));
});

const DSN = "https://0a1b@o12.ingest.de.sentry.io/345";

describe("ingestAddress", () => {
  it("is where Sentry takes the reports of the project", () => {
    expect(ingestAddress(DSN)).toBe("https://o12.ingest.de.sentry.io/api/345/envelope/?sentry_version=7&sentry_key=0a1b");
  });

  it.each([undefined, "", "https://sentry.io", "ftp://k@host/1", "https://k@host/1/../2"])("refuses %j", (dsn) =>
    expect(ingestAddress(dsn)).toBeUndefined(),
  );
});

describe("isReportFor", () => {
  it("takes only reports for our own project", () => {
    expect(isReportFor(DSN, `{"event_id":"1","dsn":"${DSN}"}\n{"type":"event"}\n{}`)).toBe(true);
    expect(isReportFor(DSN, `{"dsn":"https://9@other.example/1"}\n{}`)).toBe(false);
    expect(isReportFor(DSN, "null\n{}")).toBe(false);
    expect(isReportFor(DSN, "no report")).toBe(false);
    expect(isReportFor(undefined, "{}\n{}")).toBe(false);
  });
});
