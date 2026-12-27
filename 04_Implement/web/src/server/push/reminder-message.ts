import type { Language } from "@/i18n/languages";
import type { Texts } from "@/i18n/vi";
import { doneDays, streaks } from "@/lib/habits";
import { isFocus } from "@/lib/timer";
import type { SessionType } from "@/server/dtos/timer";
import type { PushMessage } from "./web-push";

/** One row of `take_due_reminders()`: a task, a habit, or a session that may have a task. */
export interface DueReminder {
  id: string;
  remind_at: string;
  /** The day that it is about; null for a session. */
  day: string | null;
  /** "14:00" on the clocks of the owner; null for a whole day. */
  starts_at: string | null;
  language: Language;
  devices: { endpoint: string; p256dh: string; auth: string }[];
  task: { title: string; is_private: boolean; lead_minutes: number | null } | null;
  habit: {
    name: string;
    unit: string | null;
    weekdays: number[];
    daily_target: number;
    start_date: string;
    logs: Record<string, number>;
  } | null;
  session: { session_type: SessionType; duration_minutes: number } | null;
}

const DAY = 24 * 60;

type Lines = Pick<PushMessage, "title" | "body">;

const joined = (parts: (string | false | null | undefined)[], by: string) => parts.filter(Boolean).join(by);

function aboutTask({ messages: { MSG08: say } }: Texts, task: NonNullable<DueReminder["task"]>, start: string | null): Lines {
  const dayBefore = task.lead_minutes === DAY;
  if (task.is_private) {
    if (start) return { title: (dayBefore ? say.private.tomorrowAt : say.private.at)(start) };
    return { title: dayBefore ? say.private.tomorrow : say.private.today };
  }
  const title = dayBefore ? say.tomorrow : !start ? say.today : task.lead_minutes ? say.soon : say.now;
  return { title: title(task.title), body: start ? say.at(start) : say.allDay };
}

function aboutHabit({ messages: { MSG08: say } }: Texts, habit: NonNullable<DueReminder["habit"]>, day: string): Lines {
  const { name, unit, daily_target: target, logs } = habit;
  const rule = { weekdays: habit.weekdays, dailyTarget: target, startDate: habit.start_date };
  const streak = streaks(rule, doneDays(rule, logs, day), day).current;
  const count = target > 1 && joined([`${logs[day] ?? 0}/${target}`, unit], " ");
  const body = joined([count, streak > 0 && say.streak(streak)], " · ");
  return { title: say.now(name), body: body.charAt(0).toUpperCase() + body.slice(1) };
}

/** MSG08–MSG10: what a reminder says in the language of its owner, and what opens when it is tapped. */
export function reminderMessage(t: Texts, { id, remind_at, day, starts_at, task, habit, session }: DueReminder): PushMessage {
  // Should it be sent twice, the second one takes the place of the first.
  const tag = `${id} ${remind_at}`;
  if (session) {
    const title = isFocus(session.session_type) ? t.messages.MSG09 : t.messages.MSG10;
    const body = joined([task && !task.is_private && task.title, t.time.minutes(session.duration_minutes)], " · ");
    return { title, body, url: "/timer", tag };
  }
  if (habit && day) return { ...aboutHabit(t, habit, day), url: "/habits", tag };
  if (task) return { ...aboutTask(t, task, starts_at), url: `/tasks/${id}`, tag };
  throw new Error(`a reminder about nothing: ${id}`);
}
