"use client";

import { APP_NAME } from "@/constants/app";
import { useTexts } from "@/i18n/use-texts";
import type { Texts } from "@/i18n/vi";

const NAMES = {
  tasks: (t) => t.nav.tasks,
  task: (t) => t.tasks.details,
  newTask: (t) => t.tasks.add,
  editTask: (t) => t.tasks.edit,
  search: (t) => t.tasks.search.title,
  calendar: (t) => t.nav.calendar,
  timer: (t) => t.nav.timer,
  focusHistory: (t) => t.history.title,
  stats: (t) => t.nav.stats,
  habits: (t) => t.nav.habits,
  habit: (t) => t.habits.details,
  newHabit: (t) => t.habits.add,
  editHabit: (t) => t.habits.edit,
  noSuchPage: (t) => t.problem.address.title.join(" "),
} satisfies Record<string, (t: Texts) => string>;

/**
 * The name of a page on its tab in the browser. Not the metadata of the page, which the server writes in one language.
 * Of two that are there, as with a form over a screen, the later one counts. Without `of` it is the app alone.
 */
export function PageTitle({ of }: { of?: keyof typeof NAMES }) {
  const t = useTexts();
  return <title>{of ? `${NAMES[of](t)} · ${APP_NAME}` : APP_NAME}</title>;
}
