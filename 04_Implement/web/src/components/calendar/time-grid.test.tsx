import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TaskDto } from "@/server/dtos/task";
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
    expect(html).toContain("top:133px;height:85px"); // three hours below 06:00, two hours high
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
  const summary = (readOnly: boolean) =>
    renderToStaticMarkup(<TaskSummary task={task} timeZone="Asia/Saigon" readOnly={readOnly} onClose={noop} onDelete={noop} />);
  it("offers the timer, editing and deleting to the owner", () => {
    const html = summary(false);
    expect(html).toContain("Thứ Bảy, 12 tháng 12 · 09:00–11:00");
    expect(html).toContain('href="/timer?task=abc"');
    expect(html).toContain('href="/tasks/abc/edit"');
    expect(html).toContain("Xóa");
  });
  it("only shows the partner's task (BR-04)", () => {
    const html = summary(true);
    expect(html).toContain("Học");
    expect(html).not.toContain("href=");
    expect(html).not.toContain("Xóa");
  });
});
