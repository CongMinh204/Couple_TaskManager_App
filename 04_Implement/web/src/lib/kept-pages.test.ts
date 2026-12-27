import { describe, expect, it } from "vitest";
import { ANY_ID, keptPageOf, PAGES } from "./kept-pages";

const ID = "3f0c1c0e-1f1b-4c43-9a57-0d4a5d1b7e21";

describe("the page for an address without a connection", () => {
  it("is its own where there is one", () => {
    for (const page of PAGES) expect(keptPageOf(page.replace(ANY_ID, ID))?.page).toBe(page);
  });

  it("is the one of any task or habit, with its id", () => {
    expect(keptPageOf(`/tasks/${ID}`)).toEqual({ page: `/tasks/${ANY_ID}`, id: ID });
    expect(keptPageOf(`/habits/${ID}`)).toEqual({ page: `/habits/${ANY_ID}`, id: ID });
  });

  it("is that of today for what needs a connection, and for the start of the app", () => {
    for (const path of ["/", "/tasks/new", `/tasks/${ID}/edit`, "/habits/new", "/settings", "/tasks/<b>"]) expect(keptPageOf(path)).toEqual({ page: "/tasks" });
  });

  it("is none for the server and for who is not signed in", () => {
    for (const path of ["/login", "/auth/callback", "/api/tasks", "/serwist/sw.js"]) expect(keptPageOf(path)).toBeUndefined();
  });
});
