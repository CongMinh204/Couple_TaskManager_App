import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TaskDto } from "@/server/dtos/task";
import { DayPanel } from "./day-panel";

function task(over: Partial<TaskDto>): TaskDto {
  return {
    id: Math.random().toString(36).slice(2),
    ownerId: "u",
    title: "t",
    notes: null,
    dueDate: "2026-12-12",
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
  };
}

function render(tasks: TaskDto[], over: { readOnly?: boolean; loading?: boolean } = {}) {
  return renderToStaticMarkup(
    <DayPanel
      date="2026-12-12"
      tasks={tasks}
      viewerTimeZone="Asia/Saigon"
      readOnly={over.readOnly ?? false}
      loading={over.loading ?? false}
    />,
  );
}

describe("DayPanel", () => {
  it("shows MSG20 and the add button for the owner on an empty day (UC-16 2a, UC-17)", () => {
    const html = render([]);
    expect(html).toContain("Chưa có việc nào");
    expect(html).toContain("Thêm việc vào ngày này");
    expect(html).toContain('href="/tasks/new?date=2026-12-12"');
  });

  it("hides the add button in the partner's view", () => {
    const html = render([], { readOnly: true });
    expect(html).toContain("Chưa có việc nào");
    expect(html).not.toContain("Thêm việc vào ngày này");
  });

  it("does not claim the day is empty while loading", () => {
    expect(render([], { loading: true })).not.toContain("Chưa có việc nào");
  });

  it("lists all-day tasks, draws timed tasks on the hour strip and counts them", () => {
    const html = render([
      task({ title: "Đi chợ", isAllDay: true }),
      task({ title: "Ôn tập SDD", isAllDay: false, startAt: "2026-12-12T02:00:00.000Z", endAt: "2026-12-12T04:00:00.000Z" }),
    ]);
    expect(html).toContain("Thứ Bảy, 12 tháng 12");
    expect(html).toContain("2 việc");
    expect(html).toContain("Cả ngày");
    expect(html).toContain("09:00–11:00");
    expect(html).toContain("Lịch theo giờ");
    expect(html).not.toContain("Chưa có việc nào");
  });

  it("opens a task from its block (UC-16)", () => {
    const html = render([task({ id: "abc", isAllDay: false, startAt: "2026-12-12T02:00:00.000Z", endAt: "2026-12-12T04:00:00.000Z" })]);
    expect(html).toContain('href="/tasks/abc"');
  });
});
