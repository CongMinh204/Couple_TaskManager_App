import { QueryClient, QueryObserver, type QueryKey } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { shownSince } from "./offline";

const never = () => new Promise(() => undefined);

/** `shown`: the questions of the screen, with the time of their answers or none when they failed. */
async function screen(shown: [QueryKey, number?][], { left = [], waiting = [] }: { left?: [QueryKey, number][]; waiting?: QueryKey[] } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity, networkMode: "always" } } });
  for (const [queryKey, updatedAt] of [...shown, ...left]) if (updatedAt) client.setQueryData(queryKey, {}, { updatedAt });
  const show = (queryKey: QueryKey, queryFn: () => Promise<unknown>) => new QueryObserver(client, { queryKey, queryFn }).subscribe(() => undefined);
  for (const [queryKey] of shown) show(queryKey, () => Promise.reject(new Error("offline")));
  for (const queryKey of waiting) show(queryKey, never);
  await new Promise((resolve) => setTimeout(resolve, 5));
  return shownSince(client.getQueryCache().getAll());
}

describe("how old what is shown is", () => {
  it("is the age of the oldest answer on the screen", async () => {
    expect(await screen([[["tasks", "groups"], 200], [["habits", "list"], 100]], { left: [[["stats", "one"], 1]] })).toBe(100);
  });

  it("does not count who is signed in, the settings and the labels", async () => {
    expect(await screen([[["session"], 1], [["settings"], 2], [["labels", "me"], 3], [["tasks", "groups"], 200]])).toBe(200);
  });

  it("does not count the timer, which is on every screen, but where there is nothing else", async () => {
    expect(await screen([[["timer", "state"], 1], [["tasks", "groups"], 200]])).toBe(200);
    expect(await screen([[["timer", "state"], 7]])).toBe(7);
    expect(await screen([[["timer", "state"], 7], [["timer", "history", "me", "day"], 90]])).toBe(90);
  });

  it("is unknown when nothing could be shown, and not yet known while it is being looked for", async () => {
    expect(await screen([[["timer", "state"], 7], [["stats", "one"]]])).toBe(0);
    expect(await screen([[["timer", "state"], 7]], { waiting: [["stats", "one"]] })).toBeUndefined();
  });
});
