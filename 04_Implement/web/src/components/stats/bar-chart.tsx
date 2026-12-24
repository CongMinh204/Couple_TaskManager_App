"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { Measure } from "@/lib/statistics";
import type { StatPeriod } from "@/server/dtos/statistics";
import { PersonName } from "./person-name";
import { barLabel, barName, FILL, MEASURES, type Person } from "./stats-format";

/** What one bar stands for, over the highest of its day, and inside the card at both ends of the chart. */
function Readout({ at, of, bottom, lines, children }: { at: number; of: number; bottom: string; lines: [Person, string][]; children: string }) {
  const side = at < of * 0.2 ? "-left-1.5" : at > of * 0.8 ? "-right-1.5" : "left-1/2 -translate-x-1/2";
  return (
    <span
      aria-hidden="true"
      style={{ bottom }}
      className={`pointer-events-none absolute z-[2] flex flex-col rounded-lg border border-outline bg-popover px-2.5 py-1.5 text-[12px] leading-[1.4] whitespace-nowrap shadow-[0_8px_24px_-10px_color-mix(in_srgb,var(--ink)_45%,transparent)] ${side}`}
    >
      <span className="text-[11px] text-ink-muted">{children}</span>
      {lines.length === 1 ? (
        <b className="text-[13px]">{lines[0][1]}</b>
      ) : (
        lines.map(([person, value]) => (
          <span key={person.who} className="flex items-center">
            <PersonName person={person} className="max-w-[160px] gap-[5px]" />
            <b className="ml-auto pl-3 text-[13px]">{value}</b>
          </span>
        ))
      )}
    </span>
  );
}

/**
 * SC-12 field 6: a bar for each day or month of one person, or of both beside each other. The pointer, a finger or
 * the arrow keys show the value of a bar; up to 12 bars have it on them. On computers the chart fills its card.
 */
export function BarChart({ people, measure, period }: { people: Person[]; measure: Measure; period: StatPeriod }) {
  const plot = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<number>();
  const computer = useMediaQuery("(min-width: 880px)");

  // A finger leaves its bar picked: the next touch elsewhere takes that back.
  const isPicked = picked !== undefined;
  useEffect(() => {
    if (!isPicked) return;
    const away = (e: Event) => {
      if (!plot.current?.contains(e.target as Node)) setPicked(undefined);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [isPicked]);

  const { alone, named, onBar } = MEASURES[measure];
  const two = people.length > 1;
  const dates = people[0].stats.bars.map((bar) => bar.date);
  const last = dates.length - 1;
  const many = dates.length > 12;
  const valueOf = (person: Person, i: number) => person.stats.bars[i][measure];
  const highest = Math.max(1, ...people.flatMap((p) => dates.map((_, i) => valueOf(p, i))));
  /** Of the plot, less the room for the number on the highest bar. */
  const height = (value: number) => `${value / highest} * (100% - ${many || two ? 6 : 20}px)`;

  // The pairs of 30 days do not fit on a phone: there each person has a row, with the same scale.
  const rows = many && two && !computer ? people.map((p) => [p]) : [people];

  const linesOf = (i: number): [Person, string][] => people.map((p) => [p, (two ? named : alone)(valueOf(p, i))]);
  const spoken = (i: number, of = people) =>
    `${barName(dates[i], period)}: ${of.map((p) => (two ? `${p.name} ${alone(valueOf(p, i))}` : alone(valueOf(p, i)))).join(", ")}`;

  const point = (e: PointerEvent) => {
    const { left, width } = plot.current!.getBoundingClientRect();
    setPicked(Math.min(last, Math.max(0, Math.floor(((e.clientX - left) / width) * dates.length))));
  };
  const move = (e: KeyboardEvent) => {
    const from = picked ?? last;
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[e.key];
    if (e.key === "Escape") setPicked(undefined);
    if (to === undefined) return;
    e.preventDefault();
    setPicked(Math.min(last, Math.max(0, to)));
  };

  return (
    <div className="flex flex-col min-[880px]:flex-1">
      <div
        ref={plot}
        tabIndex={0}
        role="group"
        aria-label={`${MEASURES[measure].title}: từng cột, phím mũi tên để xem con số`}
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(undefined)}
        onPointerCancel={() => setPicked(undefined)}
        onKeyDown={move}
        onFocus={() => setPicked((i) => i ?? last)}
        onBlur={() => setPicked(undefined)}
        className="flex touch-pan-y flex-col gap-1.5 min-[880px]:flex-1"
      >
        {rows.map((row, r) => (
          <div
            key={row[0].who}
            className={`relative border-b border-outline ${rows.length > 1 ? "h-[63px]" : "h-[141px] min-[880px]:h-auto min-[880px]:min-h-[141px] min-[880px]:flex-1 min-[1240px]:min-h-[111px]"}`}
          >
            <ol className="absolute inset-0 flex">
              {dates.map((date, i) => (
                <li
                  key={date}
                  className={`relative flex min-w-0 flex-1 justify-center ${many ? "gap-px" : "gap-[3px]"} ${i === picked ? "rounded-t-[4px] bg-sidebar" : ""}`}
                >
                  <span className="sr-only">{spoken(i, row)}</span>
                  {row.map((p) => {
                    const value = valueOf(p, i);
                    return (
                      <span key={p.who} aria-hidden="true" className={`flex h-full flex-col items-center justify-end gap-0.5 ${two ? "w-[38%]" : "min-w-0 flex-1"}`}>
                        {!two && !many && value > 0 && (
                          <span
                            className={`text-[11px] leading-4 font-semibold whitespace-nowrap min-[1600px]:text-[12px] ${
                              measure === "completed" && period === "7d" ? "min-[880px]:text-[12px]" : ""
                            }`}
                          >
                            {onBar(value, period)}
                          </span>
                        )}
                        {value > 0 && (
                          <span
                            className={`min-h-[3px] rounded-t-[3px] ${FILL[p.who]} ${
                              two ? "w-full max-w-3 min-[880px]:max-w-4 min-[1600px]:max-w-[22px]" : "w-[66%] max-w-[26px] min-[1600px]:max-w-10"
                            }`}
                            style={{ height: `calc(${height(value)})` }}
                          />
                        )}
                      </span>
                    );
                  })}
                  {i === picked && r === 0 && (
                    <Readout
                      at={i}
                      of={dates.length}
                      bottom={`calc(${height(Math.max(...row.map((p) => valueOf(p, i))))} + 6px)`}
                      lines={linesOf(i)}
                    >
                      {barName(date, period)}
                    </Readout>
                  )}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex pt-[5px] text-[11px] text-ink-muted">
        {dates.map((date, i) => (
          <span key={date} className={`flex min-w-0 flex-1 whitespace-nowrap ${many && i === last ? "justify-end" : "justify-center"}`}>
            {barLabel(date, period, last - i)}
          </span>
        ))}
      </div>
      <p role="status" className="sr-only">
        {isPicked && spoken(picked)}
      </p>
    </div>
  );
}
