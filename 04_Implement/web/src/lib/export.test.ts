import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import type { ExportDataDto } from "@/server/dtos/export";
import type { TaskDto } from "@/server/dtos/task";
import { exportFile } from "./export";

const task: TaskDto = {
  id: "t1",
  ownerId: "me",
  title: '- Mua sữa, "loại lớn"',
  notes: null,
  dueDate: "2026-12-24",
  isAllDay: true,
  startAt: null,
  endAt: null,
  leadMinutes: null,
  priority: "high",
  status: "todo",
  isPrivate: true,
  isOnTime: null,
  completedAt: null,
  label: { id: "l1", name: "Nhà", color: "ink" },
  seriesId: "s1",
  recurrence: { type: "daily", endDate: null, count: 5 },
  subtasks: [{ id: "u1", title: "Ghi giá", isDone: false, position: 0 }],
  focusSeconds: 1500,
  ownerTimeZone: "Asia/Saigon",
};
const data: ExportDataDto = {
  exportedAt: "2026-12-24T01:00:00.000Z",
  tasks: [task],
  labels: [{ id: "l1", name: "Nhà", color: "ink" }],
  timerSessions: [
    {
      id: "p1",
      type: "focus",
      minutes: 25,
      startedAt: "2026-12-24T00:00:00.000Z",
      endsAt: "2026-12-24T00:25:00.000Z",
      pausedAt: null,
      status: "completed",
      task: { id: "t1", title: "Mua sữa", priority: "high", seriesId: "s1", isDone: false },
    },
  ],
  habits: [],
  habitLogs: [],
  settings: {
    settings: {
      palette: "snowy",
      snowfall: true,
      fireworks: true,
      language: "vi",
      weekStart: 1,
      defaultLeadMinutes: 15,
      allDayReminderTime: "09:00",
      pomodoroMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      autoStartNext: false,
      shareTimer: true,
      focusMusic: true,
      skippedSongs: ["kids", "love"],
      endBell: "two_notes",
      partnerNickname: null,
    },
    timeZone: "Asia/Saigon",
  },
};

describe("export (UC-37)", () => {
  it("keeps everything in one JSON file", async () => {
    const file = await exportFile(data, "json", "2026-12-24");
    expect(file.name).toBe("couple-export-2026-12-24.json");
    expect(JSON.parse(await file.text())).toEqual(data);
  });

  it("puts a CSV for each table in a zip", async () => {
    const file = await exportFile(data, "csv", "2026-12-24");
    expect(file.name).toBe("couple-export-2026-12-24.zip");
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    expect(Object.keys(zip.files)).toEqual([
      "tasks.csv",
      "subtasks.csv",
      "labels.csv",
      "timer-sessions.csv",
      "habits.csv",
      "habit-checks.csv",
      "settings.csv",
    ]);

    const tasks = await zip.file("tasks.csv")!.async("string");
    const [head, row] = tasks.split("\r\n");
    expect(head.startsWith("\uFEFFid,ownerId,title,")).toBe(true);
    expect(head.endsWith("subtasks,label,repeat,repeatUntil,repeatCount")).toBe(true);
    // Excel would take the dash at the start for a formula.
    expect(row).toContain(`"'- Mua sữa, ""loại lớn"""`);
    expect(row.endsWith("1,Nhà,daily,,5")).toBe(true);

    expect(await zip.file("subtasks.csv")!.async("string")).toBe("\uFEFFtaskId,id,title,isDone,position\r\nt1,u1,Ghi giá,false,0");
    expect(await zip.file("timer-sessions.csv")!.async("string")).toContain("completed,t1,Mua sữa");
    expect(await zip.file("settings.csv")!.async("string")).toContain("kids love");
  });
});
