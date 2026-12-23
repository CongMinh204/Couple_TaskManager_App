import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "@/lib/calendar";
import { localDate } from "@/lib/task-groups";
import { groupSessions, periodRange } from "@/lib/timer";
import type {
  FocusHistoryDto,
  HistoryPeriod,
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
  task: { id: string; title: string; status: "todo" | "done" } | null;
}

const COLUMNS = "id, session_type, duration_minutes, started_at, ends_at, paused_at, status, task:tasks(id, title, status)";

/** Days, weeks or months the history goes back to. */
const PERIODS: Record<HistoryPeriod, number> = { day: 14, week: 8, month: 6 };

const RECENT_MS = 36 * 3_600_000;

function toDto(row: SessionRow): TimerSessionDto {
  return {
    id: row.id,
    type: row.session_type,
    minutes: row.duration_minutes,
    startedAt: new Date(row.started_at).toISOString(),
    endsAt: new Date(row.ends_at).toISOString(),
    pausedAt: row.paused_at && new Date(row.paused_at).toISOString(),
    status: row.status,
    task: row.task && { id: row.task.id, title: row.task.title, isDone: row.task.status === "done" },
  };
}

/** Timer sessions and focus history (SDD 4.2.11). Writes go through the functions of migration 20261223000000. */
export class TimerService {
  constructor(private readonly db: SupabaseClient) {}

  private completed(ownerId: string, from: string) {
    return this.db
      .from("timer_sessions")
      .select(COLUMNS)
      .eq("owner_id", ownerId)
      .eq("status", "completed")
      .gte("started_at", from)
      .order("started_at", { ascending: false })
      .limit(1000);
  }

  /** The running session and what led to it. */
  async getState(userId: string): Promise<TimerStateDto> {
    const [running, recent] = await Promise.all([
      this.db.from("timer_sessions").select(COLUMNS).eq("owner_id", userId).eq("status", "running").maybeSingle<SessionRow>(),
      this.completed(userId, new Date(Date.now() - RECENT_MS).toISOString()).returns<SessionRow[]>(),
    ]);
    if (running.error) throw running.error;
    if (recent.error) throw recent.error;
    return {
      session: running.data && toDto(running.data),
      recent: recent.data.map(toDto),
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

  /** A session the caller can read but does not own is the partner's (MSG18). */
  private async act(id: string, action: TimerAction | "delete"): Promise<void> {
    const { data, error } = await this.db.rpc("change_timer_session", { p_id: id, p_action: action });
    if (error) throw error;
    if ((data as { status: string }).status !== "not_found") return;
    const { data: visible } = await this.db.from("timer_sessions").select("id").eq("id", id).maybeSingle();
    throw visible ? new ForbiddenError() : new NotFoundError();
  }

  /** UC-24: completed sessions by the viewer's days, weeks or months. */
  async getHistory(userId: string, query: FocusHistoryQuery): Promise<FocusHistoryDto> {
    const ownerId = query.ownerId ?? userId;
    const [users, settings] = await Promise.all([
      this.db.from("users").select("id, time_zone").in("id", [userId, ownerId]).returns<{ id: string; time_zone: string }[]>(),
      this.db.from("settings").select("week_start").eq("user_id", userId).maybeSingle<{ week_start: number }>(),
    ]);
    if (users.error) throw users.error;
    if (settings.error) throw settings.error;
    const viewer = users.data.find((u) => u.id === userId);
    // Neither the caller nor their partner (RLS).
    if (!viewer || !users.data.some((u) => u.id === ownerId)) throw new NotFoundError();

    const timeZone = viewer.time_zone;
    const weekStart = settings.data?.week_start ?? 1;
    const first = periodRange(query.period, query.date, weekStart, PERIODS[query.period] - 1).from;
    const { to } = periodRange(query.period, query.date, weekStart);
    // A day more than needed, because the first local day can begin before that day does in UTC.
    const { data, error } = await this.completed(ownerId, `${addDays(first, -1)}T00:00:00Z`).returns<SessionRow[]>();
    if (error) throw error;
    const sessions = data.map(toDto).filter((s) => {
      const day = localDate(new Date(s.startedAt), timeZone);
      return day >= first && day <= to;
    });
    return { groups: groupSessions(sessions, query.period, weekStart, timeZone), readOnly: ownerId !== userId };
  }
}
