import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { cleanAddress, cleanReport, cleanText, createGate, reportOptions } from "./problem-report";

const ID = "2f1c0a4e-7b1d-4c55-9e0a-0123456789ab";

describe("cleanAddress", () => {
  it("drops what was searched, picked or opened, and which row it was", () => {
    expect(cleanAddress(`https://cuppo.app/tasks/${ID}?q=Học bài#settings/profile`)).toBe("https://cuppo.app/tasks/:id");
    expect(cleanAddress(`GET /api/tasks/${ID}/subtasks/${ID.toUpperCase()}`)).toBe("GET /api/tasks/:id/subtasks/:id");
    expect(cleanAddress("/tasks#access_token=abc")).toBe("/tasks");
  });

  it("keeps the files of the code", () => {
    const file = "/var/task/.next/server/chunks/[root-of-the-server]__0fz3p.k._.js";
    expect(cleanAddress(file)).toBe(file);
  });
});

describe("cleanText", () => {
  it.each([
    ['invalid input syntax for type uuid: "Học bài"', 'invalid input syntax for type uuid: "…"'],
    ['invalid input syntax for type date: "gym"', 'invalid input syntax for type date: "…"'],
    [`Unexpected token 'H', ..."title":"Học bài"... is not valid JSON`, "… is not valid JSON"],
    ['Unexpected identifier "Mua quà"', 'Unexpected identifier "…"'],
    ["Không tìm thấy “Mua quà cho Lan”", "Không tìm thấy “…”"],
    ["mail to lan.anh+x@gmail.com failed", "mail to [email] failed"],
    [`task ${ID} is gone`, "task [id] is gone"],
    ["fetch https://x.supabase.co/rest/v1/tasks?title=eq.Học failed", "fetch https://x.supabase.co/rest/v1/tasks failed"],
    ["bad token eyJhbGciOi.eyJzdWIi.c2ln", "bad token [key]"],
    ["secret 0123456789abcdef0123456789abcdef used", "secret [key] used"],
  ])("takes out what a person wrote: %s", (text, clean) => expect(cleanText(text)).toBe(clean));

  it.each([
    'new row for relation "tasks" violates check constraint "tasks_title_check"',
    'duplicate key value violates unique constraint "timer_sessions_one_running_per_owner"',
    "Cannot read properties of undefined (reading 'title')",
    "can't access property 'x', y isn't defined",
    "TypeError: fetch failed",
    "canceling statement due to statement timeout",
  ])("keeps the words of the code: %s", (text) => expect(cleanText(text)).toBe(text));

  it("is short", () => expect(cleanText("a ".repeat(5000))).toHaveLength(300));
});

/** All a version of Sentry could put into a report, each with a private word in it. */
function fullEvent(): ErrorEvent {
  return {
    type: undefined,
    event_id: "e1",
    platform: "javascript",
    environment: "production",
    release: "11e7bec",
    message: undefined,
    user: { id: "PRIVATE", email: "PRIVATE@gmail.com", ip_address: "1.2.3.4" },
    server_name: "PRIVATE",
    transaction: "/tasks/PRIVATE",
    extra: { __serialized__: { details: "Key (name)=(PRIVATE) already exists." } },
    modules: { PRIVATE: "1" },
    tags: { place: "GET /api/tasks" },
    contexts: { culture: { timezone: "PRIVATE" }, state: { state: { type: "x", value: { title: "PRIVATE" } } } },
    request: {
      url: `https://cuppo.app/tasks/${ID}?q=PRIVATE#PRIVATE`,
      query_string: "q=PRIVATE",
      cookies: { "sb-auth-token": "PRIVATE" },
      data: "PRIVATE",
      headers: { "User-Agent": "Safari", Referer: "https://cuppo.app/?q=PRIVATE", Cookie: "PRIVATE" },
    },
    breadcrumbs: [
      { category: "ui.click", message: 'button[aria-label="PRIVATE"]' },
      { category: "console", message: "PRIVATE", data: { arguments: ["PRIVATE"] } },
      { category: "navigation", data: { from: "/tasks?q=PRIVATE", to: "/tasks#PRIVATE", more: "PRIVATE" } },
      {
        category: "fetch",
        level: "error",
        message: "PRIVATE",
        data: { method: "GET", url: `/api/tasks/${ID}?q=PRIVATE`, status_code: 500, body: "PRIVATE" },
      },
    ],
    exception: {
      values: [
        {
          type: "TypeError",
          value: 'bad value: "PRIVATE"',
          mechanism: { type: "onerror", handled: false, data: { target: "PRIVATE" } },
          stacktrace: {
            frames: [
              {
                filename: "https://cuppo.app/_next/static/chunks/a.js?dpl=1",
                function: "save",
                lineno: 1,
                colno: 20,
                vars: { title: "PRIVATE" },
                context_line: "PRIVATE",
                pre_context: ["PRIVATE"],
              },
            ],
          },
        },
      ],
    },
    debug_meta: {
      images: [{ type: "sourcemap", code_file: "https://cuppo.app/_next/static/chunks/a.js?dpl=1", debug_id: "d1" }],
    },
  };
}

describe("cleanReport", () => {
  const report = JSON.parse(JSON.stringify(cleanReport(fullEvent())));

  it("lets nothing private through, wherever Sentry puts it", () => {
    expect(JSON.stringify(report)).not.toMatch(/PRIVATE|1\.2\.3\.4/);
  });

  it("still tells what went wrong, where, and what came before", () => {
    expect(report.exception.values[0]).toMatchObject({ type: "TypeError", value: 'bad value: "…"' });
    expect(report.exception.values[0].stacktrace.frames[0]).toMatchObject({ function: "save", lineno: 1, colno: 20 });
    expect(report).toMatchObject({ release: "11e7bec", environment: "production", tags: { place: "GET /api/tasks" } });
    expect(report.request).toEqual({ url: "https://cuppo.app/tasks/:id", headers: { "User-Agent": "Safari" } });
    expect(report.breadcrumbs).toEqual([
      { category: "navigation", data: { from: "/tasks", to: "/tasks" } },
      {
        type: "http",
        category: "fetch",
        level: "error",
        data: { method: "GET", url: "/api/tasks/:id", status_code: 500 },
      },
    ]);
  });

  it("names each file as its source map does", () => {
    const [frame] = report.exception.values[0].stacktrace.frames;
    expect(report.debug_meta.images).toEqual([{ type: "sourcemap", code_file: frame.filename, debug_id: "d1" }]);
  });
});

describe("createGate", () => {
  it("lets the same error through once an hour", () => {
    let time = 0;
    const gate = createGate(() => time);
    expect([gate("a"), gate("a"), gate("b")]).toEqual([true, false, true]);
    time = 3_599_999;
    expect(gate("a")).toBe(false);
    time = 3_600_000;
    expect(gate("a")).toBe(true);
  });

  it("stops at 20 in an hour, whatever they are", () => {
    let time = 0;
    const gate = createGate(() => time);
    const many = () => Array.from({ length: 50 }, (_, n) => gate(`error ${time} ${n}`)).filter(Boolean).length;
    expect([many(), many()]).toEqual([20, 0]);
    time = 3_600_000;
    expect(many()).toBe(20);
  });
});

describe("reportOptions", () => {
  it("sends an error once, and not at all when the app expects it", () => {
    const expected = new Error("no network");
    const { beforeSend } = reportOptions((error) => error === expected);
    expect(beforeSend(fullEvent(), { originalException: expected })).toBeNull();
    expect(beforeSend(fullEvent(), { originalException: new Error("bug") })?.event_id).toBe("e1");
    expect(beforeSend(fullEvent(), { originalException: new Error("bug") })).toBeNull();
  });

  it("tells two errors with the same outside apart by what caused them", () => {
    const { beforeSend } = reportOptions();
    const event = (cause: string): ErrorEvent => ({
      type: undefined,
      exception: { values: [{ type: "AuthError", value: cause }, { type: "Error", value: "sign-in required" }] },
    });
    const causes = ["flow state expired", "no answer", "no answer"];
    expect(causes.map((cause) => Boolean(beforeSend(event(cause), {})))).toEqual([true, true, false]);
  });

  it("tells the same error of two routes apart", () => {
    const { beforeSend } = reportOptions();
    const places = ["GET /api/tasks", "GET /api/habits", "GET /api/tasks"];
    expect(places.map((place) => Boolean(beforeSend({ ...fullEvent(), tags: { place } }, {})))).toEqual([true, true, false]);
  });
});
