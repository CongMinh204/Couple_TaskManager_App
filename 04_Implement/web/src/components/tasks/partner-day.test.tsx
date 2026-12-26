import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountKeys } from "@/hooks/use-account";
import { habitKeys } from "@/hooks/use-habits";
import { taskKeys } from "@/hooks/use-tasks";
import { timerKeys } from "@/hooks/use-timer";
import type { HabitDto } from "@/server/dtos/habit";
import type { PartnerDto } from "@/server/dtos/session";
import type { TaskDto } from "@/server/dtos/task";
import type { HistorySessionDto, PartnerSessionDto } from "@/server/dtos/timer";
import { PartnerDay } from "./partner-day";

const DAY = "2026-12-12"; // a Saturday
const linh: PartnerDto = { id: "linh", displayName: "Linh", ownName: "Linh Trần", avatarUrl: null, timeZone: "Asia/Shanghai" };

const task = (title: string, over: Partial<TaskDto> = {}): TaskDto => ({
  id: title,
  ownerId: "u",
  title,
  notes: null,
  dueDate: DAY,
  isAllDay: true,
  startAt: null,
  endAt: null,
  leadMinutes: null,
  priority: "medium",
  status: "todo",
  isPrivate: false,
  isOnTime: null,
  completedAt: null,
  label: null,
  seriesId: null,
  recurrence: null,
  subtasks: [],
  focusSeconds: 0,
  ownerTimeZone: "Asia/Saigon",
  ...over,
});
/** From and to in Asia/Saigon. */
const timed = (title: string, from: string, to: string, over: Partial<TaskDto> = {}) =>
  task(title, {
    isAllDay: false,
    startAt: new Date(`${DAY}T${from}:00+07:00`).toISOString(),
    endAt: new Date(`${DAY}T${to}:00+07:00`).toISOString(),
    ...over,
  });
const habit = (name: string, over: Partial<HabitDto> = {}): HabitDto => ({
  id: name,
  name,
  icon: "book",
  color: "ink",
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  dailyTarget: 1,
  unit: null,
  reminderTime: null,
  startDate: "2026-12-01",
  isArchived: false,
  todayCount: 0,
  isDoneToday: false,
  currentStreak: 3,
  longestStreak: 9,
  recentDays: [],
  ...over,
});
const focused = (id: string, minutes: number): HistorySessionDto => ({
  id,
  type: "focus",
  minutes,
  startedAt: `${DAY}T01:00:00.000Z`,
  endsAt: `${DAY}T01:25:00.000Z`,
  task: null,
  isPrivate: false,
});
const running: PartnerSessionDto = {
  id: "s",
  type: "focus",
  minutes: 25,
  startedAt: `${DAY}T03:00:00.000Z`,
  endsAt: `${DAY}T03:25:00.000Z`,
  pausedAt: null,
  task: { id: "a", title: "Luyện đề nghe", priority: "high" },
  isPrivate: false,
};

type Day = { mine?: TaskDto[]; theirs?: TaskDto[]; session?: PartnerSessionDto | null; done?: HistorySessionDto[]; habits?: HabitDto[] };

/** What can be read, with a line between the elements. */
function text({ mine = [], theirs = [], session = null, done = [], habits = [] }: Day) {
  const client = new QueryClient();
  const groups = (today: TaskDto[]) => ({ overdue: [], today, upcoming: [], progress: { done: 0, total: 0 }, readOnly: false, todayDate: DAY });
  client.setQueryData(accountKeys.session, { id: "u", email: "", displayName: "aiden", avatarUrl: null, timeZone: "Asia/Saigon", partner: linh });
  client.setQueryData(taskKeys.groups({}), groups(mine));
  client.setQueryData(taskKeys.groups({ ownerId: linh.id }), groups(theirs));
  client.setQueryData(timerKeys.partner, { session, now: `${DAY}T03:15:00.000Z`, skew: 0 });
  client.setQueryData(timerKeys.history({ ownerId: linh.id, period: "day", date: DAY }), {
    from: DAY,
    to: DAY,
    sessions: done,
    previous: null,
    next: null,
    latest: null,
    readOnly: true,
  });
  client.setQueryData(habitKeys.list(linh.id), { habits, today: DAY, readOnly: true });
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <PartnerDay partner={linh} />
    </QueryClientProvider>,
  )
    // A running time has each digit in a cell of its own (Digits), and still reads as one.
    .replace(/<span class="[^"]*before:content-[^"]*">(\d)<\/span>/g, "$1")
    .replace(/<[^>]+>/g, "|")
    .replace(/\|+/g, "|");
}

describe("PartnerDay", () => {
  beforeEach(() => vi.useFakeTimers({ now: Date.parse(`${DAY}T10:15:00+07:00`) }));
  afterEach(() => vi.useRealTimers());

  it("says so when there is nothing", () => {
    const shown = text({});
    expect(shown).toContain("|Ngày của Linh|Chỉ xem · giờ đã đổi sang múi giờ của bạn|");
    expect(shown).toContain("|Không thấy Linh trong phiên nào|Hôm nay chưa có phiên tập trung nào|");
    expect(shown).toContain("|Chưa ai có việc theo giờ|");
    expect(shown).not.toContain("Cả ngày");
    expect(shown).not.toContain("Thói quen hôm nay");
  });

  it("counts down their session and tells what it is for", () => {
    const shown = text({ session: running, done: [focused("a", 25), focused("b", 25)] });
    expect(shown).toContain("|25:00|Đang tập trung đến 10:25|Luyện đề nghe|Đã xong 2 phiên · 50 phút|");
    expect(text({ session: { ...running, task: null } })).toContain("|Không gắn việc|Phiên đầu tiên hôm nay|");
    expect(text({ session: { ...running, pausedAt: `${DAY}T03:05:00.000Z` } })).toContain("|20:00|Đang tạm dừng|Luyện đề nghe|");
  });

  it("never names a private task", () => {
    const shown = text({ session: { ...running, task: null, isPrivate: true } });
    expect(shown).toContain("|Việc riêng tư|");
    expect(shown).not.toContain("Không gắn việc");
  });

  it("has the tasks of both side by side: the two most important ones without a time, the others by hour", () => {
    const shown = text({
      mine: [
        task("Đi chợ", { status: "done", priority: "high" }),
        task("Tưới cây", { priority: "low" }),
        task("Đóng tiền điện"),
        task("Gọi mẹ", { priority: "high" }),
        timed("Ôn tập", "09:00", "11:00"),
      ],
      theirs: [timed("Họp lớp", "14:00", "15:00"), task("Hôm qua", { dueDate: "2026-12-11" })],
    });
    expect(shown).toContain("|Tôi|");
    expect(shown).toContain("|Cả ngày|Gọi mẹ|Đóng tiền điện|và 2 việc nữa|");
    expect(shown.indexOf("|Ôn tập|")).toBeLessThan(shown.indexOf("|Họp lớp|"));
    expect(shown).not.toContain("Hôm qua");
    expect(shown).not.toContain("Chưa ai có việc theo giờ");
  });

  it("lists the habits that are asked for today", () => {
    const shown = text({
      habits: [
        habit("Đọc sách", { isDoneToday: true, todayCount: 1, currentStreak: 12 }),
        habit("Uống nước"),
        habit("Chạy bộ", { weekdays: [1] }),
        habit("Yoga", { startDate: "2026-12-20" }),
        habit("Vẽ", { isArchived: true }),
      ],
    });
    expect(shown).toContain("|Thói quen hôm nay|1|/2 xong|");
    expect(shown).toContain("|Đọc sách|12| ngày|");
    expect(shown).toContain("|Uống nước|3| ngày|");
    for (const other of ["Chạy bộ", "Yoga", "Vẽ"]) expect(shown).not.toContain(other);
  });
});
