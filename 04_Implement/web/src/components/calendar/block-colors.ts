import type { TaskDto } from "@/server/dtos/task";

const onPaper = (color: string, part: string) => `color-mix(in srgb, ${color} ${part}, var(--paper))`;
/** As much of it as leaves the words readable in all palettes. */
const ofLabel = (name: string): [todo: string, done: string] => [onPaper(`var(--label-${name})`, "40%"), onPaper(`var(--label-${name})`, "18%")];

/** Fill of a task block by its label's colour key, to do and done (mockup "Lịch tuần": the done ones are paler). */
const FILLS: Record<string, [todo: string, done: string]> = {
  "accent-2": [onPaper("var(--accent-2)", "70%"), onPaper("var(--accent-2)", "18%")],
  accent: [onPaper("var(--accent)", "var(--accent-part)"), onPaper("var(--accent)", "18%")],
  muted: [onPaper("var(--ink-muted)", "23%"), onPaper("var(--ink-muted)", "11%")],
  ink: ["var(--ink)", onPaper("var(--ink)", "21%")],
  orange: ofLabel("orange"),
  pink: ofLabel("pink"),
  purple: ofLabel("purple"),
  blue: ofLabel("blue"),
  green: ofLabel("green"),
  brown: ofLabel("brown"),
  none: [onPaper("var(--lift)", "55%"), onPaper("var(--lift)", "20%")],
};

/** Colours of a task in the week grid. Text on a coloured fill stands out a little more than ink. */
export function blockColors(task: TaskDto): { background: string; color: string } {
  const key = task.label ? (task.label.color in FILLS ? task.label.color : "muted") : "none";
  const done = task.status === "done";
  return {
    background: FILLS[key][done ? 1 : 0],
    color: done ? "var(--ink)" : key === "ink" ? "var(--paper)" : "color-mix(in srgb, var(--ink) 85%, var(--deep))",
  };
}

/** Outline of a block: ink around the open one, a thin line where there is no label, else a gap to its neighbours. */
export function blockRing(task: TaskDto, open: boolean): string {
  if (open) return "0 0 0 2px var(--paper), 0 0 0 4px var(--ink)";
  if (task.label) return "0 0 0 1px var(--paper)";
  return `inset 0 0 0 1px ${task.status === "done" ? "color-mix(in srgb, var(--ink) 30%, transparent)" : "var(--ink)"}`;
}
