import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { timerKeys, type TimerState } from "@/hooks/use-timer";
import type { TaskDto } from "@/server/dtos/task";
import type { TimerSessionDto } from "@/server/dtos/timer";
import { TaskSummary } from "./task-summary";
import { TimeGrid } from "./time-grid";

const task: TaskDto = {
  id: "abc",
  ownerId: "u",
  title: "Ôn tập SDD",
  notes: null,
  dueDate: "2026-12-12",
  isAllDay: false,
  startAt: "2026-12-12T02:00:00.000Z", // 09:00–11:00 in Asia/Saigon
  endAt: "2026-12-12T04:00:00.000Z",
  leadMinutes: 15,
  priority: "high",
  status: "todo",
  isPrivate: false,
  isOnTime: null,
  completedAt: null,
  label: { id: "l", name: "Học", color: "accent-2" },
  seriesId: null,
  recurrence: null,
  subtasks: [],
  focusSeconds: 0,
  ownerTimeZone: "Asia/Saigon",
};
const noop = () => {};

function grid(days: string[], over: { phone?: boolean; openId?: string; detail?: string } = {}) {
  return renderToStaticMarkup(
    <TimeGrid
      days={days}
      today="2026-12-01"
      tasksByDay={{ "2026-12-12": [task, { ...task, id: "all", title: "Đi chợ", isAllDay: true, startAt: null, endAt: null }] }}
      timeZone="Asia/Saigon"
      phone={over.phone ?? false}
      openId={over.openId}
      onOpen={noop}
      onPickDay={noop}
      detail={over.detail}
    />,
  );
}
const week = ["07", "08", "09", "10", "11", "12", "13"].map((d) => `2026-12-${d}`);

describe("TimeGrid", () => {
  it("shows the days, the all-day row and a block with its hours", () => {
    const html = grid(week);
    expect(html).toContain('aria-label="Thứ Bảy, 12 tháng 12"');
    expect(html).toContain("UTC+7");
    expect(html).toContain('aria-label="Đi chợ, Cả ngày"');
    expect(html).toContain('aria-label="Ôn tập SDD, 09:00–11:00"');
    expect(html).toContain(">09:00–11:00<");
    expect(html).toContain("top:134px;height:84px"); // three hours below 06:00, two hours high, 2 px away from every line
  });
  it("shows only the titles in a phone's week, and the hours in its 3 days", () => {
    expect(grid(week, { phone: true })).not.toContain(">09:00–11:00<");
    expect(grid(week.slice(4), { phone: true })).toContain(">09:00–11:00<");
  });
  it("shows the details beside the open task only", () => {
    expect(grid(week, { openId: "abc", detail: "chi tiết" })).toContain("chi tiết");
    expect(grid(week, { openId: "gone", detail: "chi tiết" })).not.toContain("chi tiết");
  });
});

describe("TaskSummary", () => {
  /** `session` is what the timer does. */
  const summary = (readOnly: boolean, session: TimerSessionDto | null = null, status: TaskDto["status"] = "todo") => {
    const client = new QueryClient();
    const nothing = { recent: [], together: null, news: null, stamp: null };
    client.setQueryData<TimerState>(timerKeys.state, { ...nothing, session, now: "2026-12-12T03:27:56.000Z", skew: 0 });
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <TaskSummary task={{ ...task, status }} timeZone="Asia/Saigon" readOnly={readOnly} onClose={noop} onDelete={noop} />
      </QueryClientProvider>,
    );
  };
  const paused = (taskId: string): TimerSessionDto => ({
    id: "s",
    type: "focus",
    minutes: 25,
    startedAt: "2026-12-12T03:20:00.000Z",
    endsAt: "2026-12-12T03:45:00.000Z",
    pausedAt: "2026-12-12T03:27:56.000Z",
    status: "running",
    task: { id: taskId, title: "Ôn tập SDD", priority: "high", seriesId: null, isDone: false },
  });
  it("offers the timer, editing and deleting to the owner", () => {
    const html = summary(false);
    expect(html).toContain("Thứ Bảy, 12 tháng 12 · 09:00–11:00");
    expect(html).toContain('href="/timer?task=abc"');
    expect(html).toContain('href="/tasks/abc/edit"');
    expect(html).toContain("Xóa");
  });
  it("shows the time left where the button was while the session of the task runs", () => {
    const html = summary(false, paused("abc"));
    expect(html).toContain('aria-label="Đang tạm dừng, còn 17:04. Về Hẹn giờ"');
    expect(html).toContain('href="/timer"');
    expect(html).not.toContain("Bắt đầu");
  });
  it("offers no other session while one runs", () => {
    const html = summary(false, paused("other"));
    expect(html).not.toContain('href="/timer');
    expect(html).toContain('href="/tasks/abc/edit"');
  });
  it("has nothing to start for a done task", () => {
    const html = summary(false, null, "done");
    expect(html).not.toContain("Bắt đầu");
    expect(html).toContain('href="/tasks/abc/edit"');
  });
  it("only shows the partner's task (BR-04)", () => {
    const html = summary(true);
    expect(html).toContain("Học");
    expect(html).not.toContain("href=");
    expect(html).not.toContain("Xóa");
  });
});
