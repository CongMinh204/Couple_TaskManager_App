import "server-only";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type {
  CalendarDto,
  CompleteTaskResultDto,
  DeleteScope,
  LabelDto,
  Priority,
  RepeatType,
  SubtaskDto,
  TaskDto,
  TaskGroupsDto,
  TaskStatus,
} from "@/server/dtos/task";
import { ForbiddenError, NotFoundError, ValidationError } from "@/shared/errors/app-errors";
import type { CreateTaskRequest, SubtaskInput } from "@/shared/task-schema";
import { addDays } from "@/lib/calendar";
import { groupTasks, localDate } from "@/lib/task-groups";
import { allRows } from "@/server/persistence/all-rows";
import { likePattern } from "@/shared/search";

interface TaskRow {
  id: string;
  owner_id: string;
  series_id: string | null;
  title: string;
  notes: string | null;
  due_date: string;
  is_all_day: boolean;
  start_at: string | null;
  end_at: string | null;
  lead_minutes: number | null;
  priority: Priority;
  status: TaskStatus;
  is_private: boolean;
  is_on_time: boolean | null;
  completed_at: string | null;
  focus_seconds: number;
  label: LabelDto | null;
  series: { repeat_type: RepeatType; end_date: string | null; max_count: number | null } | null;
  subtasks: { id: string; title: string; is_done: boolean; position: number }[];
}

const TASK_SELECT = `id, owner_id, series_id, title, notes, due_date, is_all_day, start_at, end_at, lead_minutes,
  priority, status, is_private, is_on_time, completed_at, focus_seconds,
  label:labels(id, name, color),
  series:recurrences(repeat_type, end_date, max_count),
  subtasks(id, title, is_done, position)`;

type RpcResult = { status: "ok" | "not_found"; id?: string; next_id?: string | null; task_id?: string };

/** DB errors that mean bad input rather than a server fault. */
function rethrow(error: PostgrestError): never {
  if (error.code === "23503") throw new ValidationError({ labelId: "MSG02" });
  if (error.code === "23514" || error.code === "22P02" || error.code === "22007") throw new ValidationError({});
  throw error;
}

function toDto(row: TaskRow, ownerTimeZone: string): TaskDto {
  const subtasks: SubtaskDto[] = [...row.subtasks]
    .sort((a, b) => a.position - b.position)
    .map((s) => ({ id: s.id, title: s.title, isDone: s.is_done, position: s.position }));
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    notes: row.notes,
    dueDate: row.due_date,
    isAllDay: row.is_all_day,
    startAt: row.start_at && new Date(row.start_at).toISOString(),
    endAt: row.end_at && new Date(row.end_at).toISOString(),
    leadMinutes: row.lead_minutes,
    priority: row.priority,
    status: row.status,
    isPrivate: row.is_private,
    isOnTime: row.is_on_time,
    completedAt: row.completed_at && new Date(row.completed_at).toISOString(),
    label: row.label,
    seriesId: row.series_id,
    recurrence: row.series
      ? { type: row.series.repeat_type, endDate: row.series.end_date, count: row.series.max_count }
      : null,
    subtasks,
    focusSeconds: row.focus_seconds,
    ownerTimeZone,
  };
}

/** Request fields (camelCase) to the jsonb the task functions take (snake_case). */
function toPayload(f: Partial<CreateTaskRequest>): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  const set = (key: string, value: unknown) => value !== undefined && (p[key] = value);
  set("title", f.title);
  set("notes", f.notes);
  set("due_date", f.dueDate);
  set("is_all_day", f.isAllDay);
  set("start_time", f.isAllDay ? null : f.startTime);
  set("end_time", f.isAllDay ? null : f.endTime);
  set("lead_minutes", f.leadMinutes);
  set("priority", f.priority);
  set("label_id", f.labelId);
  set("is_private", f.isPrivate);
  if (f.recurrence !== undefined)
    p.recurrence = f.recurrence && {
      repeat_type: f.recurrence.type,
      end_date: f.recurrence.endDate,
      max_count: f.recurrence.count,
    };
  return p;
}

/** Tasks, occurrences and sub-tasks (SDD 4.2.3, 4.2.4). Writes go through the functions of migration 20261220030000. */
export class TaskService {
  constructor(private readonly db: SupabaseClient) {}

  /** The owner's zone; NotFoundError when the owner is neither the caller nor their partner (RLS). */
  private async ownerTimeZone(ownerId: string): Promise<string> {
    const { data, error } = await this.db.from("users").select("time_zone").eq("id", ownerId).maybeSingle();
    if (error) throw error;
    if (!data) throw new NotFoundError();
    return data.time_zone as string;
  }

  /** UC-04: Overdue / Today / Upcoming in the owner's zone (BR-11). */
  async getTasks(userId: string, query: { ownerId?: string; labelId?: string }): Promise<TaskGroupsDto> {
    const ownerId = query.ownerId ?? userId;
    const tz = await this.ownerTimeZone(ownerId);
    const today = localDate(new Date(), tz);
    let q = this.db
      .from("tasks")
      .select(TASK_SELECT)
      .eq("owner_id", ownerId)
      .or(`status.eq.todo,due_date.eq.${today}`)
      .order("due_date")
      .limit(500);
    if (query.labelId) q = q.eq("label_id", query.labelId);
    const { data, error } = await q.returns<TaskRow[]>();
    if (error) rethrow(error);
    const groups = groupTasks(
      data.map((r) => toDto(r, tz)),
      today,
    );
    return { ...groups, readOnly: ownerId !== userId, todayDate: today };
  }

  /**
   * UC-15/UC-16: done and not-done tasks whose due day lies within two days of [from, to]. A timed task
   * can fall on another day in the viewer's zone than its due day in the owner's zone, so the range is
   * widened and the client picks the day (lib/calendar). The partner's private tasks never come back (RLS).
   */
  async getCalendar(userId: string, query: { ownerId?: string; from: string; to: string }): Promise<CalendarDto> {
    const ownerId = query.ownerId ?? userId;
    const tz = await this.ownerTimeZone(ownerId);
    const { data, error } = await this.db
      .from("tasks")
      .select(TASK_SELECT)
      .eq("owner_id", ownerId)
      .gte("due_date", addDays(query.from, -2))
      .lte("due_date", addDays(query.to, 2))
      .order("due_date")
      .limit(1000)
      .returns<TaskRow[]>();
    if (error) rethrow(error);
    return { tasks: data.map((r) => toDto(r, tz)), readOnly: ownerId !== userId };
  }

  /**
   * UC-11: title, notes, label and sub-tasks without diacritics (BR-35). Done and not-done tasks,
   * newest due day first. The partner's private tasks never match (RLS, BR-05).
   */
  async searchTasks(
    userId: string,
    query: { keyword: string; ownerId?: string; status?: TaskStatus; labelId?: string },
  ): Promise<TaskDto[]> {
    const ownerId = query.ownerId ?? userId;
    const tz = await this.ownerTimeZone(ownerId);
    let q = this.db
      .from("tasks")
      .select(TASK_SELECT)
      .eq("owner_id", ownerId)
      .order("status", { ascending: false })
      .order("due_date", { ascending: false })
      .limit(100);
    if (query.keyword.trim()) q = q.ilike("search_text", likePattern(query.keyword));
    if (query.status) q = q.eq("status", query.status);
    if (query.labelId) q = q.eq("label_id", query.labelId);
    const { data, error } = await q.returns<TaskRow[]>();
    if (error) rethrow(error);
    return data.map((r) => toDto(r, tz));
  }

  /** UC-09. */
  async getTask(id: string): Promise<TaskDto> {
    const { data, error } = await this.db.from("tasks").select(TASK_SELECT).eq("id", id).maybeSingle<TaskRow>();
    if (error) rethrow(error);
    if (!data) throw new NotFoundError();
    return toDto(data, await this.ownerTimeZone(data.owner_id));
  }

  /**
   * Calls a task function. A task the caller can read but does not own is the partner's:
   * ForbiddenError (MSG18, UC-03 4a); anything else not found is NotFoundError.
   */
  private async rpc(fn: string, args: Record<string, unknown>, taskId?: string): Promise<RpcResult> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) rethrow(error);
    if ((data as RpcResult).status === "not_found") {
      if (taskId) {
        const { data: visible } = await this.db.from("tasks").select("id").eq("id", taskId).maybeSingle();
        if (visible) throw new ForbiddenError();
      }
      throw new NotFoundError();
    }
    return data as RpcResult;
  }

  /** UC-05. */
  async createTask(req: CreateTaskRequest): Promise<TaskDto> {
    const p = { ...toPayload(req), subtasks: req.subtasks.map((title) => ({ title })) };
    const { id } = await this.rpc("create_task", { p });
    return this.getTask(id!);
  }

  /** UC-06: only given fields change; 'series' also updates the other not-done occurrences. */
  async updateTask(
    id: string,
    fields: Partial<CreateTaskRequest>,
    scope: DeleteScope,
    subtasks?: SubtaskInput[],
  ): Promise<TaskDto> {
    const p = toPayload(fields);
    if (subtasks) p.subtasks = subtasks.map((s) => ({ id: s.id, title: s.title, is_done: s.isDone }));
    await this.rpc("update_task", { p_id: id, p, p_scope: scope }, id);
    return this.getTask(id);
  }

  /** UC-07: Done, on-time flag (BR-19) and the next occurrence (BR-13). */
  async completeTask(id: string): Promise<CompleteTaskResultDto> {
    const { next_id } = await this.rpc("complete_task", { p_id: id }, id);
    const [task, nextOccurrence] = await Promise.all([this.getTask(id), next_id ? this.getTask(next_id) : null]);
    return { task, nextOccurrence };
  }

  /** UC-07 1a. */
  async uncompleteTask(id: string): Promise<TaskDto> {
    await this.rpc("uncomplete_task", { p_id: id }, id);
    return this.getTask(id);
  }

  /** UC-08, BR-18. */
  async deleteTask(id: string, scope: DeleteScope): Promise<void> {
    await this.rpc("delete_task", { p_id: id, p_scope: scope }, id);
  }

  /** UC-10: never completes the parent (BR-16). */
  async toggleSubtask(taskId: string, subtaskId: string, isDone: boolean): Promise<SubtaskDto> {
    const { task_id } = await this.rpc("toggle_subtask", { p_subtask_id: subtaskId, p_done: isDone }, taskId);
    if (task_id !== taskId) throw new NotFoundError();
    const sub = (await this.getTask(taskId)).subtasks.find((s) => s.id === subtaskId);
    if (!sub) throw new NotFoundError();
    return sub;
  }

  /** Every task of the caller, for the export (UC-37). */
  async getAll(userId: string): Promise<TaskDto[]> {
    const tz = await this.ownerTimeZone(userId);
    const rows = await allRows<TaskRow>((from, to) =>
      this.db.from("tasks").select(TASK_SELECT).eq("owner_id", userId).order("due_date").order("id").range(from, to).returns<TaskRow[]>(),
    );
    return rows.map((r) => toDto(r, tz));
  }

  /** What UC-36 would delete. */
  async countCompleted(userId: string): Promise<number> {
    const { count, error } = await this.db
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", userId)
      .eq("status", "done");
    if (error) throw error;
    return count ?? 0;
  }

  /** UC-36. Returns how many tasks were deleted. */
  async deleteCompleted(): Promise<number> {
    const { data, error } = await this.db.rpc("delete_completed_tasks");
    if (error) throw error;
    return (data as { count: number }).count;
  }
}
