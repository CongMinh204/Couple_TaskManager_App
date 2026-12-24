import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "@/lib/calendar";
import { startOfDay } from "@/lib/dates";
import { localDate } from "@/lib/task-groups";
import { periodRange } from "@/lib/timer";
import { allRows } from "@/server/persistence/all-rows";
import type { Priority, RepeatType } from "@/server/dtos/task";
import type {
  FocusHistoryDto,
  HistorySessionDto,
  PartnerTimerDto,
  SessionStatus,
  SessionType,
  TimerAction,
  TimerSessionDto,
  TimerStateDto,
} from "@/server/dtos/timer";
import { ForbiddenError, NotFoundError, ValidationError } from "@/shared/errors/app-errors";
import type { FocusHistoryQuery, StartTimerRequest } from "@/shared/timer-schema";

interface SessionRow {
  id: string;
  session_type: SessionType;
  duration_minutes: number;
  started_at: string;
  ends_at: string;
  paused_at: string | null;
  status: SessionStatus;
  task: { id: string; title: string; status: "todo" | "done"; priority: Priority; series_id: string | null } | null;
}

const COLUMNS = `id, session_type, duration_minutes, started_at, ends_at, paused_at, status,
  task:tasks(id, title, status, priority, series_id)`;

interface HistoryRow {
  id: string;
  session_type: HistorySessionDto["type"];
  duration_minutes: number;
  started_at: string;
  ends_at: string;
  task_id: string | null;
  task: {
    id: string;
    title: string;
    priority: Priority;
    series_id: string | null;
    series: { repeat_type: RepeatType } | null;
  } | null;
}

const HISTORY_COLUMNS = `id, session_type, duration_minutes, started_at, ends_at, task_id,
  task:tasks(id, title, priority, series_id, series:recurrences(repeat_type))`;

/** What `partner_timer_session` returns. */
interface PartnerSessionRow {
  id: string;
  session_type: "focus" | "custom";
  duration_minutes: number;
  started_at: string;
  ends_at: string;
  paused_at: string | null;
  is_private: boolean;
  task: { id: string; title: string; priority: Priority } | null;
}

const RECENT_MS = 36 * 3_600_000;

const iso = (time: string) => new Date(time).toISOString();

function toDto({ task, ...row }: SessionRow): TimerSessionDto {
  return {
    id: row.id,
    type: row.session_type,
    minutes: row.duration_minutes,
    startedAt: iso(row.started_at),
    endsAt: iso(row.ends_at),
    pausedAt: row.paused_at && iso(row.paused_at),
    status: row.status,
    task: task && {
      id: task.id,
      title: task.title,
      priority: task.priority,
      seriesId: task.series_id,
      isDone: task.status === "done",
    },
  };
}

function toHistoryDto({ task, ...row }: HistoryRow): HistorySessionDto {
  return {
    id: row.id,
    type: row.session_type,
    minutes: row.duration_minutes,
    startedAt: iso(row.started_at),
    endsAt: iso(row.ends_at),
    task: task && {
      id: task.id,
      title: task.title,
      priority: task.priority,
      seriesId: task.series_id,
      repeat: task.series?.repeat_type ?? null,
    },
    // RLS keeps the partner's private tasks back, so the session has a task that cannot be read.
    isPrivate: !task && !!row.task_id,
  };
}

/** Timer sessions and focus history (SDD 4.2.11). Writes go through functions of the database. */
export class TimerService {
  constructor(private readonly db: SupabaseClient) {}

  /** The running session and what led to it. */
  async getState(userId: string): Promise<TimerStateDto> {
    const [running, recent] = await Promise.all([
      this.db.from("timer_sessions").select(COLUMNS).eq("owner_id", userId).eq("status", "running").maybeSingle<SessionRow>(),
      this.db
        .from("timer_sessions")
        .select(COLUMNS)
        .eq("owner_id", userId)
        .eq("status", "completed")
        .gte("started_at", new Date(Date.now() - RECENT_MS).toISOString())
        .order("started_at", { ascending: false })
        .returns<SessionRow[]>(),
    ]);
    if (running.error) throw running.error;
    if (recent.error) throw recent.error;
    return {
      session: running.data && toDto(running.data),
      recent: recent.data.map(toDto),
      now: new Date().toISOString(),
    };
  }

  /** The partner's focus session while it runs or is paused, unless they do not share it. */
  async getPartnerState(): Promise<PartnerTimerDto> {
    const { data, error } = await this.db.rpc("partner_timer_session");
    if (error) throw error;
    const row = data as PartnerSessionRow | null;
    return {
      session: row && {
        id: row.id,
        type: row.session_type,
        minutes: row.duration_minutes,
        startedAt: iso(row.started_at),
        endsAt: iso(row.ends_at),
        pausedAt: row.paused_at && iso(row.paused_at),
        task: row.task,
        isPrivate: row.is_private,
      },
      now: new Date().toISOString(),
    };
  }

  /** UC-21: one session at a time; a running one is stopped first. */
  async start(userId: string, req: StartTimerRequest): Promise<TimerStateDto> {
    const { data, error } = await this.db.rpc("start_timer_session", {
      p_type: req.type,
      p_minutes: req.minutes,
      p_task_id: req.taskId,
    });
    if (error?.code === "23514") throw new ValidationError({ minutes: "MSG19" });
    if (error) throw error;
    if ((data as { status: string }).status === "not_found") throw new NotFoundError();
    return this.getState(userId);
  }

  /** UC-21, UC-22. What the action found (paused, already ended, stopped elsewhere) shows in the returned state. */
  async change(userId: string, id: string, action: TimerAction): Promise<TimerStateDto> {
    await this.act(id, action);
    return this.getState(userId);
  }

  /** UC-25. */
  async deleteSession(id: string): Promise<void> {
    await this.act(id, "delete");
  }

  /** UC-25: the time of a saved session goes to another task of the caller, or to none. */
  async moveSession(id: string, taskId: string | null): Promise<void> {
    await this.write(id, "move_timer_session", { p_id: id, p_task_id: taskId });
  }

  private act(id: string, action: TimerAction | "delete"): Promise<void> {
    return this.write(id, "change_timer_session", { p_id: id, p_action: action });
  }

  /** A session the caller can read but does not own is the partner's (MSG18). */
  private async write(id: string, fn: string, args: Record<string, unknown>): Promise<void> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw error;
    if ((data as { status: string }).status !== "not_found") return;
    const { data: visible } = await this.db.from("timer_sessions").select("id").eq("id", id).maybeSingle();
    throw visible ? new ForbiddenError() : new NotFoundError();
  }

  /** UC-24: the focus sessions of one day, week or month of the viewer. */
  async getHistory(userId: string, query: FocusHistoryQuery): Promise<FocusHistoryDto> {
    const ownerId = query.ownerId ?? userId;
    const focus = (columns: string, oldestFirst = false) =>
      this.db
        .from("timer_sessions")
        .select(columns)
        .eq("owner_id", ownerId)
        .eq("status", "completed")
        .in("session_type", ["focus", "custom"])
        .order("started_at", { ascending: oldestFirst });
    type Start = { started_at: string };
    const [users, settings, last] = await Promise.all([
      this.db.from("users").select("id, time_zone").in("id", [userId, ownerId]).returns<{ id: string; time_zone: string }[]>(),
      this.db.from("settings").select("week_start").eq("user_id", userId).maybeSingle<{ week_start: number }>(),
      focus("started_at").limit(1).maybeSingle<Start>(),
    ]);
    if (users.error) throw users.error;
    if (settings.error) throw settings.error;
    if (last.error) throw last.error;
    const viewer = users.data.find((u) => u.id === userId);
    // Neither the caller nor their partner (RLS).
    if (!viewer || !users.data.some((u) => u.id === ownerId)) throw new NotFoundError();

    const zone = viewer.time_zone;
    const dayOf = (row: Start | null) => row && localDate(new Date(row.started_at), zone);
    const latest = dayOf(last.data);
    const date = query.date ?? latest ?? localDate(new Date(), zone);
    const { from, to } = periodRange(query.period, date, settings.data?.week_start ?? 1);
    const begin = startOfDay(from, zone).toISOString();
    const end = startOfDay(addDays(to, 1), zone).toISOString();
    const [rows, before, after] = await Promise.all([
      allRows<HistoryRow>((first, last) =>
        focus(HISTORY_COLUMNS).gte("started_at", begin).lt("started_at", end).range(first, last).returns<HistoryRow[]>(),
      ),
      focus("started_at").lt("started_at", begin).limit(1).maybeSingle<Start>(),
      focus("started_at", true).gte("started_at", end).limit(1).maybeSingle<Start>(),
    ]);
    if (before.error) throw before.error;
    if (after.error) throw after.error;
    return {
      from,
      to,
      sessions: rows.map(toHistoryDto),
      previous: dayOf(before.data),
      next: dayOf(after.data),
      latest,
      readOnly: ownerId !== userId,
    };
  }

  /** Every session of the caller, for the export (UC-37). */
  async getAll(userId: string): Promise<TimerSessionDto[]> {
    const rows = await allRows<SessionRow>((from, to) =>
      this.db.from("timer_sessions").select(COLUMNS).eq("owner_id", userId).order("started_at").range(from, to).returns<SessionRow[]>(),
    );
    return rows.map(toDto);
  }
}
