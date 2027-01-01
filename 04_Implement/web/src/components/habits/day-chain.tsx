"use client";

import { Fragment, useCallback, useRef, useState, type CSSProperties } from "react";
import { useAppear, useChange } from "@/hooks/use-motion";
import { useTexts } from "@/i18n/use-texts";
import { addDays, weekdayOf } from "@/lib/calendar";
import { CHAIN_DAYS, chainDays, chainParts, isDue, streakStart } from "@/lib/habits";
import { move } from "@/lib/motion";
import type { HabitDto } from "@/server/dtos/habit";
import { HABIT_ON, HABIT_PALE, HABIT_STREAK } from "./habit-colors";
import { Tick } from "./tick";

const WEEK = 7;
/** Least width of a day beyond a week: on the boards 30 days have 912px, and 18 have 576px. */
const DAY_PX = 30.35;

/** As many days as an element has room for, a week or more and not over `most`, and the ref to put on it. */
function useDays(most: number) {
  const [days, setDays] = useState(0);
  const ref = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      const measure = () => setDays(Math.min(most, Math.max(WEEK, Math.floor(el.clientWidth / DAY_PX))));
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    },
    [most],
  );
  return [ref, days] as const;
}

/** The days over chains of the same width: weekdays for a week, else dates. */
export function ChainDates({ today, most = CHAIN_DAYS, className }: { today: string; most?: number; className: string }) {
  const t = useTexts();
  const [ref, count] = useDays(most);
  return (
    <span ref={ref} aria-hidden="true" className={`flex text-xs text-ink-muted ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const date = addDays(today, i + 1 - count);
        const day = Number(date.slice(8));
        return (
          <span key={date} className={`min-w-0 flex-1 text-center whitespace-nowrap ${date === today ? "font-medium text-ink" : ""}`}>
            {count === WEEK ? t.dates.weekdays[weekdayOf(date)] : i === 0 || day === 1 ? t.dates.dayMonth(date) : day}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Draws the days from left to right, as fast as a whole chain takes 720 ms. What moves carries the days it goes `from`
 * and `to`: to measure it would make the browser lay out the page once for every chain.
 */
function drawIn(chain: HTMLElement, count: number, wait: number) {
  for (const part of chain.querySelectorAll<HTMLElement>("[data-from]")) {
    const [from, to] = [part.dataset.from, part.dataset.to].map(Number);
    const delay = wait + 200 + (720 * from) / count;
    if (part.dataset.to) {
      // A band starts as a circle, a line as nothing.
      const cut = (right: string) => `inset(0 ${right} 0 0 round 99px)`;
      const start = { clipPath: cut(`calc(100% - ${part.dataset.start})`), opacity: 0 };
      const duration = Math.max(240, (820 * (to - from)) / count);
      move(part, [start, { opacity: 1, offset: 0.1 }, { clipPath: cut("0px") }], { duration, delay });
    } else move(part, [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 300, delay: delay + 60 });
  }
}

/** The band that ends today gets a day longer or shorter: it is stretched there, which lays nothing out anew. */
function stretch(chain: HTMLElement, count: number, isDone: boolean) {
  const band = chain.querySelector<HTMLElement>("[data-last]");
  if (!band) return;
  const now = band.offsetWidth;
  const was = now + ((isDone ? -1 : 1) * chain.clientWidth) / count;
  const frames = [`scaleX(${was / now})`, "none"].map((transform) => ({ transform, transformOrigin: "0 0" }));
  if (was > 0) move(band, frames, { duration: 440, delay: 140 });
}

/** A light on the bands of the current streak, which runs along the whole chain once. */
const GLEAM =
  "after:absolute after:inset-y-0 after:left-(--back) after:w-[100cqw] after:[transform:translateX(calc(-50%-70px))] after:animate-[gleam_1.8s_var(--ease)_1s] after:bg-[linear-gradient(100deg,transparent_calc(50%-60px),color-mix(in_srgb,var(--gleam)_60%,transparent)_50%,transparent_calc(50%+60px))]";

export type ChainHabit = Pick<
  HabitDto,
  "color" | "weekdays" | "dailyTarget" | "startDate" | "isDoneToday" | "currentStreak" | "recentDays"
>;

/**
 * The last days of a habit, today last: days that were done one after the other are one band, in full colour for the
 * streak that goes on, and a thin line joins them over the days off. A dot is a missed day, a dashed ring is today
 * while it is open: a check lets the band slide there. `--band` is the height.
 */
export function DayChain({ habit, today, most = CHAIN_DAYS, className }: { habit: ChainHabit; today: string; most?: number; className: string }) {
  const t = useTexts();
  const chain = useRef<HTMLElement>(null);
  const [measure, count] = useDays(most);
  const ref = useCallback(
    (el: HTMLElement | null) => {
      chain.current = el;
      return measure(el);
    },
    [measure],
  );
  useAppear((wait) => drawIn(chain.current!, count, wait), count > 0);

  const { color, startDate } = habit;
  const since = streakStart(habit, today);
  const look = (current: boolean) => (current ? `${HABIT_STREAK[color]} border-ink` : `${HABIT_PALE[color]} border-outline`);
  const done = new Set(habit.recentDays);
  const days = chainDays(habit, done, today, count);
  const isDone = days[count - 1]?.state === "done";
  // The parts are those of a day that is done. Until then they end at the last done day, and that of today is hidden.
  const { bands, lines } = chainParts(isDone ? days : chainDays(habit, new Set(done).add(today), today, count), since);
  const lastDone = days.findLastIndex((d) => d.state === "done");
  useChange(isDone, () => stretch(chain.current!, count, isDone));
  const at = (day: number, unit = "%") => `${(100 * day) / count}${unit}`;

  return (
    <span
      ref={ref}
      role="img"
      aria-label={t.habits.doneOfDays(days.filter((d) => d.state === "done").length, count)}
      className={`relative flex min-w-0 @container ${className}`}
    >
      {/* With more or fewer days in the chain these are other parts: they do not slide. */}
      <Fragment key={count}>
        {lines.map(({ from, to, current }) => (
          <span
            key={`${days[Math.floor(from)].date} ${from % 1}`}
            data-from={from}
            data-to={to}
            data-start="0px"
            style={{ left: at(from), right: at(count - (isDone ? to : Math.max(from, Math.min(to, lastDone + 0.5)))) }}
            className={`absolute top-1/2 h-1.5 -translate-y-1/2 border-y ${look(current)}`}
          />
        ))}
        {bands.map(({ from, to, current, cutBefore, cutAfter }) => {
          const open = !isDone && to === count;
          const alone = open && to - from === 1;
          const start = cutBefore ? from : from + 0.5;
          const end = open && !alone ? to - 1 : to;
          return (
            <span
              key={days[from].date}
              data-from={alone ? undefined : from}
              data-to={to}
              data-start="var(--band)"
              data-last={to === count && !alone ? "" : undefined}
              style={
                {
                  left: cutBefore ? at(from) : `calc(${at(start)} - var(--band) / 2)`,
                  right: cutAfter ? at(count - end) : `calc(${at(count - end + 0.5)} - var(--band) / 2)`,
                  "--back": `calc(${cutBefore ? 0 : 0.5} * var(--band) - ${at(start, "cqw")})`,
                } as CSSProperties
              }
              className={`absolute inset-y-0 overflow-hidden border transition-[scale] delay-150 duration-300 ease-(--ease) ${look(current)} ${
                cutBefore ? "border-l-0" : "rounded-l-full"
              } ${cutAfter ? "border-r-0" : "rounded-r-full"} ${alone ? "scale-0" : ""} ${current ? GLEAM : ""}`}
            />
          );
        })}
      </Fragment>
      {days.map(({ date, state }, i) => {
        const now = i === count - 1;
        return (
          <span key={date} className="relative grid h-(--band) min-w-0 flex-1 place-items-center">
            {/* Only where there is room before it. */}
            {date === startDate && count > WEEK && i >= 4 && (
              <span className="absolute right-[calc(100%+8px)] text-xs whitespace-nowrap text-ink-muted">{t.habits.startedOn(t.dates.dayMonth(startDate))}</span>
            )}
            {state === "miss" && <span data-from={i + 0.4} className="size-2 rounded-full bg-outline" />}
            {now && isDue(habit, today) && (
              <span
                data-from={isDone ? undefined : i + 0.2}
                className={`absolute top-0 left-[max(0px,calc(50%-var(--band)/2))] size-(--band) rounded-full border-2 border-dashed border-ink transition-opacity delay-200 duration-200 ${
                  isDone ? "opacity-0" : ""
                }`}
              />
            )}
            {(now ? state !== "none" : count === WEEK && state === "done") && (
              <span data-from={isDone || !now ? i + 0.3 : undefined} className="relative">
                <Tick
                  done={isDone || !now}
                  after={460}
                  className={`size-[calc(var(--band)*0.62)] ${date >= since ? HABIT_ON[color] : "text-ink"}`}
                />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
