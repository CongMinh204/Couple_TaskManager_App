import { QueryClient } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";
import type { TimerSessionDto, TimerStateDto, TogetherDto } from "@/server/dtos/timer";
import { lookAtTimer } from "@/services/timer";
import { look } from "./use-together";
import { TIMER_SCOPE, timerKeys, type TimerState } from "./use-timer";

vi.mock("@/services/timer", () => ({ lookAtTimer: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: vi.fn() }));

const state = (stamp: string, more: Partial<TimerStateDto> = {}): TimerStateDto => ({
  session: null,
  recent: [],
  together: null,
  news: null,
  stamp,
  now: new Date().toISOString(),
  ...more,
});
/** The app knows `stamp`, and the partner has done something since: the server answers when `answer` is called. */
function open(stamp: string) {
  const client = new QueryClient();
  client.setQueryData<TimerState>(timerKeys.state, { ...state(stamp), skew: 0 });
  let answer!: (state: TimerStateDto | null) => void;
  vi.mocked(lookAtTimer).mockReturnValue(new Promise((done) => (answer = (state) => done({ state }))));
  return { client, answer: (state: TimerStateDto | null) => answer(state), stamp: () => client.getQueryData<TimerState>(timerKeys.state)?.stamp };
}

beforeEach(() => vi.mocked(lookAtTimer).mockReset());

it("takes what the partner has done", async () => {
  const app = open("old");
  const looking = look(app.client);
  expect(lookAtTimer).toHaveBeenCalledWith("old");
  app.answer(state("new"));
  await looking;
  expect(app.stamp()).toBe("new");
});

it("changes nothing when there is nothing new", async () => {
  const app = open("old");
  const before = app.client.getQueryData(timerKeys.state);
  const looking = look(app.client);
  app.answer(null);
  await looking;
  expect(app.client.getQueryData(timerKeys.state)).toBe(before);
});

it("drops an answer that is older than what the user did meanwhile", async () => {
  const app = open("old");
  const looking = look(app.client);
  app.client.setQueryData<TimerState>(timerKeys.state, { ...state("mine"), skew: 0 });
  app.answer(state("older"));
  await looking;
  expect(app.stamp()).toBe("mine");
});

it("drops it too while the user is changing something", async () => {
  const app = open("old");
  const looking = look(app.client);
  const command = app.client.getMutationCache().build(app.client, { scope: TIMER_SCOPE, mutationFn: () => new Promise(() => undefined) });
  void command.execute(undefined);
  app.answer(state("older"));
  await looking;
  expect(app.stamp()).toBe("old");
});

it("knows that the partner is in no session once they have left the one of both", async () => {
  const app = open("old");
  app.client.setQueryData<TimerState>(timerKeys.state, { ...state("old", { together: {} as TogetherDto }), skew: 0 });
  app.client.setQueryData(timerKeys.partner, { session: { id: "s2" }, skew: 0 });
  const looking = look(app.client);
  app.answer(state("new", { news: { what: "left", at: new Date().toISOString() } }));
  await looking;
  expect(app.client.getQueryData(timerKeys.partner)).toEqual({ session: null, skew: 0 });
});

it("reads the history and the partner's timer again when the partner has ended the session of both", async () => {
  const app = open("old");
  const read = vi.spyOn(app.client, "invalidateQueries");
  const looking = look(app.client);
  app.answer(state("new", { recent: [{ id: "s1" } as TimerSessionDto] }));
  await looking;
  expect(read.mock.calls.map(([filters]) => filters?.queryKey)).toEqual(expect.arrayContaining([timerKeys.partner, timerKeys.histories]));
});
