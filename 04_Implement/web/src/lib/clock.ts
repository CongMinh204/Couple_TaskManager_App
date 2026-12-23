/** Times of the day as "HH:mm". */

export function clockTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** What people type for a time: "9", "930", "0930", "9:30", "9h30". Null when it is not one. */
export function parseClock(text: string): string | null {
  const match = /^(\d{1,2})(?:\D(\d{0,2}))?$/.exec(text.trim()) ?? /^(\d{1,2})(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const [hour, minute] = [Number(match[1]), Number(match[2] ?? 0)];
  return hour < 24 && minute < 60 ? clockTime(hour, minute) : null;
}

/** Some minutes later or earlier, on a round step (09:07 and 5 make 09:10). Never leaves the day. */
export function shiftClock(time: string, step: number): string {
  const [hour, minute] = time.split(":").map(Number);
  const steps = (hour * 60 + minute) / Math.abs(step);
  const to = (step > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1) * Math.abs(step);
  return to < 0 || to >= 24 * 60 ? time : clockTime(Math.floor(to / 60), to % 60);
}
