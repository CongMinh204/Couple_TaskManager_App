"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useAppear } from "@/hooks/use-motion";
import { useTexts } from "@/i18n/use-texts";
import { move } from "@/lib/motion";
import { labelShares, largestFirst, type LabelPart, type Measure } from "@/lib/statistics";
import type { BarDto, StatSpan } from "@/server/dtos/statistics";
import { Parts, Swatch } from "./label-look";
import { axisLabels, barName, detailText, FILL, measureTexts, pressedLabel, shareName, type Person } from "./stats-format";

/** Someone in a chart, with the parts of their columns. */
export interface Counted extends Person {
  parts: LabelPart[];
}

/** More bars than this stand close together. */
const MANY = 12;

/** What a column stands for, beside it. It shows for the pointer and for the keyboard, and stays inside the screen. */
function HoverCard({ person, bar, measure, title, toRight, near }: { person: Counted; bar: BarDto; measure: Measure; title: string; toRight: boolean; near: string }) {
  const t = useTexts();
  const card = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = card.current!;
    el.style.translate = "";
    const at = el.getBoundingClientRect();
    const screen = el.closest("main")!.getBoundingClientRect();
    const x = Math.max(screen.left + 8 - at.left, Math.min(0, screen.right - 8 - at.right));
    if (x) el.style.translate = `${x}px`;
  });
  const { say } = measureTexts(t, measure);
  const shares = largestFirst(labelShares(person.parts, bar.labels, measure));
  return (
    <span
      ref={card}
      style={{ [toRight ? "left" : "right"]: near }}
      className="pointer-events-none absolute bottom-0 z-[2] flex w-max flex-col gap-[3px] rounded-[10px] border border-outline bg-popover px-3 pt-2 pb-[9px] text-left text-[12px] leading-[18px] whitespace-nowrap shadow-[0_8px_24px_-10px_color-mix(in_srgb,var(--shade)_45%,transparent)] transition-opacity duration-[120ms] min-[1600px]:bottom-3.5 starting:opacity-0"
    >
      <span className="flex items-baseline justify-between gap-4">
        <span className="max-w-[210px] truncate text-ink-muted">{title}</span>
        <b className="text-[13px]">{bar[measure] ? say(bar[measure]) : t.stats.nothing}</b>
      </span>
      {shares.length > 0 && (
        <>
          <span className="grid grid-cols-[10px_1fr_auto_auto] items-center gap-x-2 gap-y-px">
            {shares.map((share) => (
              <span key={share.part.key} className="contents">
                <Swatch part={share.part} />
                <span className="max-w-[130px] truncate">{shareName(t, share)}</span>
                <span className="text-right text-ink-muted">{say(share.amount)}</span>
                <b className="text-right">{share.percent}%</b>
              </span>
            ))}
          </span>
          <span className="mt-[3px] border-t border-hairline pt-[5px] text-ink-muted">{detailText(t, bar, measure)}</span>
        </>
      )}
    </span>
  );
}

/**
 * The columns of one person, split by label, or of two people beside each other. One of the buttons is in the order of
 * the Tab key; the arrows go to the others.
 */
function Columns({
  people,
  named,
  measure,
  today,
  highest,
  pressed,
  lit,
  onPress,
  className,
}: {
  people: Counted[];
  /** Two people are on the screen, so it says whose a column is. */
  named: boolean;
  measure: Measure;
  today: string;
  highest: number;
  /** The first day of a column. */
  pressed?: string;
  lit?: string;
  onPress: (day?: string) => void;
  className: string;
}) {
  const t = useTexts();
  const plot = useRef<HTMLDivElement>(null);
  const computer = useMediaQuery("(min-width: 880px)");
  const [{ stats }] = people;
  const { bars, unit } = stats;
  const last = bars.length - 1;
  const [reached, setReached] = useState(last);
  const [pointed, setPointed] = useState<{ at: number; who: Person["who"] }>();
  const many = bars.length > MANY;
  const pair = people.length > 1;

  useAppear(() =>
    plot.current!.querySelectorAll("[data-column]").forEach((column, i, all) =>
      move(column, [{ transform: "scaleY(0)" }, { transform: "none" }], { duration: 480, delay: (i / all.length) * 220 }),
    ),
  );

  const goTo = (at: number) => plot.current!.querySelectorAll<HTMLElement>("button")[Math.min(last, Math.max(0, at))].focus();
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setPointed(undefined);
      onPress(undefined);
    }
    const to = { ArrowLeft: reached - 1, ArrowRight: reached + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    goTo(to);
  };
  const { title, spoken } = measureTexts(t, measure);
  const speak = (person: Counted, bar: BarDto) => {
    const shares = largestFirst(labelShares(person.parts, bar.labels, measure)).map((share) => `${shareName(t, share)} ${share.percent}%`);
    const words = bar[measure] ? [spoken(bar[measure]), detailText(t, bar, measure), ...shares].join(", ") : t.stats.nothingSpoken;
    return named ? `${person.name}: ${words}` : words;
  };

  return (
    <div
      ref={plot}
      role="group"
      aria-label={t.stats.chart(title, unit, named && !pair ? people[0].name : undefined)}
      onKeyDown={onKeyDown}
      onPointerLeave={() => setPointed(undefined)}
      className={`flex border-b border-outline ${className}`}
    >
      {bars.map(({ from }, i) => {
        const own = people.map((person) => ({ person, bar: person.stats.bars[i] }));
        const some = own.some(({ bar }) => bar[measure] > 0);
        const isPressed = from === pressed;
        const name = barName(t, own[0].bar, unit, today);
        return (
          <button
            key={from}
            type="button"
            tabIndex={i === reached ? 0 : -1}
            aria-pressed={isPressed}
            aria-disabled={!some}
            aria-label={`${name}. ${own.map(({ person, bar }) => speak(person, bar)).join(". ")}`}
            onClick={() => some && onPress(isPressed ? undefined : from)}
            onFocus={(e) => {
              setReached(i);
              const { who } = (own.find(({ bar }) => bar[measure]) ?? own[0]).person;
              if (computer && e.currentTarget.matches(":focus-visible")) setPointed({ at: i, who });
            }}
            onBlur={() => setPointed(undefined)}
            className={`relative flex h-full min-w-0 flex-1 justify-center rounded-t-[4px] transition-opacity duration-[120ms] aria-disabled:cursor-default ${
              pressed && !isPressed && pointed?.at !== i ? "opacity-[.38]" : ""
            }`}
          >
            {own.map(({ person, bar }) => {
              const isPointed = pointed?.at === i && pointed.who === person.who;
              const amount = bar[measure];
              return (
                <span
                  key={person.who}
                  onPointerEnter={(e) => e.pointerType === "mouse" && computer && setPointed({ at: i, who: person.who })}
                  className={`relative flex h-full flex-col items-center justify-end rounded-t-[4px] transition-colors duration-[120ms] ${pair ? "w-[46%]" : "w-full"} ${isPointed ? "bg-sidebar" : ""}`}
                >
                  {amount > 0 &&
                    (named ? (
                      <span
                        data-column
                        className={`min-h-[3px] origin-bottom rounded-t-[3px] ${FILL[person.who]} ${pair ? "w-[83%]" : "w-[66%]"} max-w-3.5 min-[880px]:max-w-4 min-[1600px]:max-w-6`}
                        style={{ height: `${(100 * amount) / highest}%` }}
                      />
                    ) : (
                      <span
                        data-column
                        className={`relative flex min-h-[3px] max-w-9 origin-bottom flex-col-reverse overflow-hidden min-[880px]:max-w-8 min-[1600px]:max-w-11 ${
                          bars.length > 7 ? "w-[78%]" : "w-[82%]"
                        } ${many ? "rounded-t-[3px] min-[1600px]:rounded-t-[4px]" : "rounded-t-[4px]"}`}
                        style={{ height: `calc(${amount / highest} * (100% - 6px))` }}
                      >
                        <Parts shares={labelShares(person.parts, bar.labels, measure)} way="up" lit={lit} />
                      </span>
                    ))}
                  {isPointed && (
                    <HoverCard
                      person={person}
                      bar={bar}
                      measure={measure}
                      title={named ? `${person.name} · ${name}` : name}
                      toRight={i < bars.length * 0.55}
                      // Beside the column, not at the far end of the place it has.
                      near="calc(min(100%, 50% + 34px) + 4px)"
                    />
                  )}
                </span>
              );
            })}
          </button>
        );
      })}
    </div>
  );
}

/** Of labels under many columns, those that are this near to the one of the pressed column make room for it. */
const NEAR = 4;

/**
 * SC-12 field 6: a column for each day, week or month. That of one person is split by label, two people have one each
 * in their own colour. There are no numbers on it: the pointer shows them beside it, and pressing it puts them into the
 * panel of the labels. On computers the chart fills its card.
 */
export function BarChart({
  people,
  measure,
  span,
  pressed,
  lit,
  onPress,
}: {
  people: Counted[];
  measure: Measure;
  span: StatSpan;
  pressed?: string;
  /** The label that is pointed at beside the chart. */
  lit?: string;
  onPress: (day?: string) => void;
}) {
  const t = useTexts();
  const large = useMediaQuery("(min-width: 1600px)");
  const [{ stats }] = people;
  const { bars, unit, today } = stats;
  const many = bars.length > MANY;
  const two = people.length > 1;
  // Many pairs need a large window. Elsewhere each person has a row, with the same scale.
  const rows = two && many && !large ? people.map((person) => [person]) : [people];
  const highest = Math.max(1, ...people.flatMap((person) => person.stats.bars.map((bar) => bar[measure])));
  const at = bars.findIndex(({ from }) => from === pressed);
  const labels = axisLabels(t, bars, unit, span);
  const last = bars.length - 1;

  return (
    <div className="flex flex-col min-[880px]:flex-1">
      {rows.map((row) => (
        <Columns
          key={row[0].who}
          people={row}
          named={two}
          measure={measure}
          today={today}
          highest={highest}
          pressed={pressed}
          lit={lit}
          onPress={onPress}
          className={
            rows.length > 1
              ? "mt-1.5 h-[71px] min-[880px]:h-auto min-[880px]:min-h-[50px] min-[880px]:flex-1"
              : `min-[880px]:h-auto min-[880px]:min-h-[110px] min-[880px]:flex-1 ${two ? "h-[150px] pt-1.5" : "h-[169px]"}`
          }
        />
      ))}
      <div aria-hidden="true" className="flex pt-[5px] text-[11px] text-ink-muted">
        {labels.map(({ text, hidden }, i) => {
          const isPressed = i === at;
          const inTheWay = at >= 0 && many && !isPressed && Math.abs(i - at) <= NEAR;
          return (
            <span
              key={bars[i].from}
              className={`flex min-w-0 flex-1 whitespace-nowrap ${many && i === last ? "justify-end" : many && !i ? "justify-start" : "justify-center"} ${
                isPressed
                  ? "font-bold text-ink"
                  : inTheWay
                    ? "invisible"
                    : hidden === "narrow"
                      ? "max-[1599px]:invisible"
                      : hidden === "narrowest"
                        ? "min-[1240px]:max-[1599px]:invisible"
                        : ""
              }`}
            >
              {isPressed ? pressedLabel(t, labels[i], bars[i], unit) : text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
