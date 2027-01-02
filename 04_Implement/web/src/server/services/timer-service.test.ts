import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { NotFoundError, ValidationError } from "@/shared/errors/app-errors";
import { TimerService } from "./timer-service";

vi.mock("server-only", () => ({}));

/** What `shared_session()` has of every session of two. */
const base = {
  id: "s1",
  session_type: "focus",
  duration_minutes: 50,
  shared_minutes: 50,
  cycle_position: 2,
  paused_by_me: null,
  is_host: true,
  expires_at: "2027-01-02T20:10:00+00:00",
  next_type: null,
  next_minutes: null,
  ends_at: null,
  paused_at: null,
  is_private: false,
  task: null,
};
const row = {
  id: "mine",
  session_type: "focus",
  duration_minutes: 30,
  full_minutes: 50,
  started_at: "2027-01-02T20:20:00+00:00",
  ends_at: "2027-01-02T20:50:00+00:00",
  paused_at: null,
  status: "running",
  task: null,
};

interface Answers {
  session?: object | null;
  news?: { what: string; at: string } | null;
  running?: object | null;
  recent?: object[];
  change?: { data?: unknown; error?: { code: string } | null };
}

/** A database with these rows. `calls` is what was asked of it, in order. */
function service({ session = null, news = null, running = null, recent = [], change }: Answers = {}) {
  const calls: unknown[] = [];
  const query = {
    select: () => query,
    eq: () => query,
    gte: () => query,
    order: () => query,
    maybeSingle: async () => ({ data: running, error: null }),
    returns: async () => ({ data: recent, error: null }),
  };
  const db = {
    rpc: async (name: string, args?: unknown) => {
      calls.push(args ? [name, args] : name);
      if (name === "change_shared_session") return { data: null, error: null, ...change };
      return { data: session || news ? { stamp: "now", news, session } : null, error: null };
    },
    from: (table: string) => {
      calls.push(table);
      return query;
    },
  };
  return { service: new TimerService(db as unknown as SupabaseClient), calls };
}
const together = async (session: object) => (await service({ session: { ...base, ...session } }).service.getState("me")).together;

describe("the session of both", () => {
  it("is none for two who have never had one", async () => {
    expect(await service().service.getState("me")).toMatchObject({ together: null, news: null, stamp: null });
  });

  it("is an invitation, as the one who sent it sees it", async () => {
    expect(await together({ state: "asking" })).toEqual({ id: "s1", type: "focus", minutes: 50, state: "asking", until: "2027-01-02T20:10:00.000Z" });
  });

  it("is an invitation, as the one who got it sees it", async () => {
    const asked = { state: "asking", is_host: false };
    expect(await together(asked)).toMatchObject({ state: "asked", until: "2027-01-02T20:10:00.000Z", running: null });
    const begun = { ...asked, ends_at: "2027-01-02T20:45:00+00:00", paused_at: "2027-01-02T20:05:00+00:00" };
    expect(await together(begun)).toMatchObject({
      running: { minutes: 50, endsAt: "2027-01-02T20:45:00.000Z", pausedAt: "2027-01-02T20:05:00.000Z" },
    });
  });

  it("says who has paused it, and what the partner works on", async () => {
    const task = { id: "t", title: "Đọc chương 3", priority: "high" };
    expect(await together({ state: "joined", task })).toMatchObject({ state: "joined", pausedBy: null, position: 2, task, isPrivate: false });
    expect(await together({ state: "joined", paused_by_me: true })).toMatchObject({ pausedBy: "me" });
    expect(await together({ state: "joined", paused_by_me: false, is_private: true })).toMatchObject({ pausedBy: "partner", task: null, isPrivate: true });
  });

  it("says what comes next once it is over", async () => {
    expect(await together({ state: "over", shared_minutes: 30, next_type: "short_break", next_minutes: 10 })).toEqual({
      id: "s1",
      type: "focus",
      minutes: 50,
      state: "over",
      shared: 30,
      next: { type: "short_break", minutes: 10 },
    });
  });
});

it("has all of a session that the user came into later while it runs, and then the part they were in it", async () => {
  const state = await service({ running: row, recent: [{ ...row, status: "completed" }] }).service.getState("me");
  expect([state.session?.minutes, state.recent[0].minutes]).toEqual([50, 30]);
});

describe("looking whether there is anything new", () => {
  it("reads nothing else while there is not", async () => {
    const { service: timer, calls } = service({ session: { ...base, state: "joined" } });
    expect(await timer.look("me", "now")).toEqual({ state: null });
    expect(calls).toEqual(["shared_session"]);
    expect(await service().service.look("me", null)).toEqual({ state: null });
  });

  it("brings the whole state when there is", async () => {
    const news = { what: "paused", at: "2027-01-02T20:30:00+00:00" };
    const { service: timer } = service({ session: { ...base, state: "joined" }, news });
    const { state } = await timer.look("me", "before");
    expect(state).toMatchObject({ stamp: "now", news: { what: "paused", at: "2027-01-02T20:30:00.000Z" }, together: { state: "joined" } });
  });

  it("takes the stamp before the sessions, so that a change in between is not missed", async () => {
    const { service: timer, calls } = service();
    await timer.getState("me");
    expect(calls).toEqual(["shared_session", "timer_sessions", "timer_sessions"]);
  });
});

describe("doing something in it", () => {
  const ask = { type: "focus" as const, minutes: 50, taskId: null };

  it("hands on what the partner should hear of", async () => {
    const tell = { what: "asked", partner_id: "linh", session_type: "focus", duration_minutes: 50 };
    const { service: timer, calls } = service({ session: { ...base, state: "asking" }, change: { data: { status: "ok", tell } } });
    const { state, notice } = await timer.together("me", "ask", ask);
    expect(calls[0]).toEqual(["change_shared_session", { p_action: "ask", p_type: "focus", p_minutes: 50, p_task_id: null }]);
    expect(state.together?.state).toBe("asking");
    expect(notice).toEqual(tell);
  });

  it("has nothing to hand on when nothing has changed", async () => {
    const { service: timer } = service({ change: { data: { status: "ok" } } });
    expect((await timer.together("me", "cancel", { taskId: null })).notice).toBeNull();
  });

  it("refuses a length that no session has, and who has no partner", async () => {
    await expect(service({ change: { error: { code: "23514" } } }).service.together("me", "ask", ask)).rejects.toBeInstanceOf(ValidationError);
    await expect(service({ change: { data: { status: "not_found" } } }).service.together("me", "ask", ask)).rejects.toBeInstanceOf(NotFoundError);
  });
});
