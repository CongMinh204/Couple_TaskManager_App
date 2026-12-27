import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/services/api-client";
import { isExpected } from "./report-problem";

afterEach(() => vi.unstubAllGlobals());

describe("isExpected", () => {
  it("leaves out what the server has answered: it reports its own errors", () => {
    expect(isExpected(new ApiClientError({ code: "MSG18", status: 403 }))).toBe(true);
    expect(isExpected(new ApiClientError({ code: "ERROR", status: 500 }))).toBe(true);
  });

  it("reports when the server broke off, for instance at its time limit", () => {
    const error = new ApiClientError({ code: "ERROR", status: 504 }, false);
    expect(isExpected(error)).toBe(false);
    expect(error.message).toBe("no answer, status 504");
  });

  it.each([
    new TypeError("Failed to fetch"),
    new TypeError("Load failed"),
    new TypeError("NetworkError when attempting to fetch resource."),
    new DOMException("The operation was aborted.", "AbortError"),
  ])("leaves out a lost network and what was called off: %s", (error) => expect(isExpected(error)).toBe(true));

  it.each([new TypeError("x is undefined"), new Error("Failed to fetch"), new DOMException("full", "QuotaExceededError"), "text", null])(
    "reports everything else: %s",
    (error) => expect(isExpected(error)).toBe(false),
  );

  it("leaves out a change of screen dropped on a hidden page, and no other invalid state", () => {
    const hidden = "Transition was aborted because of invalid state. Document hidden";
    expect(isExpected(new DOMException(hidden, "InvalidStateError"))).toBe(true);
    expect(isExpected(new DOMException("The object is in an invalid state.", "InvalidStateError"))).toBe(false);
  });

  it("leaves out the service worker a crawler refuses, and no other refusal", () => {
    const refusal = (stack: string) => Object.assign(new Error("Rejected"), { stack });
    expect(isExpected(refusal("Error: Rejected\n    at ServiceWorkerContainer.register (<anonymous>:364:195)"))).toBe(true);
    expect(isExpected(refusal("Error: Rejected\n    at wrsParams.serviceWorkers.navigator.serviceWorker.register"))).toBe(true);
    expect(isExpected(refusal("Error: Rejected\n    at save (tasks.ts:1:1)"))).toBe(false);
    expect(isExpected(new TypeError("Failed to register a ServiceWorker"))).toBe(false);
  });

  it("is silent without a network", () => {
    vi.stubGlobal("navigator", { onLine: false });
    expect(isExpected(new TypeError("x is undefined"))).toBe(true);
  });
});
