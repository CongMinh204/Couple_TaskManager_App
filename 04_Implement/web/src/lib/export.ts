import type { ExportDataDto } from "@/server/dtos/export";

export type ExportFormat = "json" | "csv";

/** The tables of the CSV files (UC-37). What is inside a row gets columns or a table of its own. */
export function exportTables({ tasks, labels, timerSessions, habits, habitLogs, settings }: ExportDataDto): Record<string, object[]> {
  return {
    tasks: tasks.map(({ label, recurrence, subtasks, ...task }) => ({
      ...task,
      subtasks: subtasks.length,
      label: label?.name,
      repeat: recurrence?.type,
      repeatUntil: recurrence?.endDate,
      repeatCount: recurrence?.count,
    })),
    subtasks: tasks.flatMap((task) => task.subtasks.map((subtask) => ({ taskId: task.id, ...subtask }))),
    labels,
    "timer-sessions": timerSessions.map(({ task, ...session }) => ({ ...session, taskId: task?.id, task: task?.title })),
    habits: habits.map(({ weekdays, ...habit }) => ({ ...habit, weekdays: weekdays.join(" ") })),
    "habit-checks": habitLogs,
    settings: [{ ...settings.settings, skippedSongs: settings.settings.skippedSongs.join(" "), timeZone: settings.timeZone }],
  };
}

/** Makes the file on the device: one JSON, or a zip with a CSV for each table. `today` is the user's date. */
export async function exportFile(data: ExportDataDto, format: ExportFormat, today: string): Promise<File> {
  const name = `cup-po-export-${today}`;
  if (format === "json") return new File([JSON.stringify(data, null, 2)], `${name}.json`, { type: "application/json" });

  // Large, and only needed here.
  const [{ default: JSZip }, { default: Papa }] = await Promise.all([import("jszip"), import("papaparse")]);
  const zip = new JSZip();
  for (const [table, rows] of Object.entries(exportTables(data))) {
    // The mark at the start is how Excel knows that it is UTF-8. A title like "- Mua sữa" is not a formula.
    zip.file(`${table}.csv`, `\uFEFF${Papa.unparse(rows, { escapeFormulae: true })}`);
  }
  return new File([await zip.generateAsync({ type: "blob", compression: "DEFLATE" })], `${name}.zip`, { type: "application/zip" });
}

export function downloadFile(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // The browser reads it after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
