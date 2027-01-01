"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Digits } from "@/components/ui/digits";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { addLap, elapsedAt, startStopwatch, stopStopwatch, useStopwatch, type StopwatchState } from "@/hooks/use-stopwatch";
import { useTexts } from "@/i18n/use-texts";
import { lapExtremes, stopwatchText } from "@/lib/timer";
import { columns, TimerCard } from "./timer-card";

function Elapsed({ watch }: { watch: StopwatchState }) {
  const [now, setNow] = useState(() => Date.now());
  const running = watch.startedAt !== null;
  useEffect(() => {
    if (!running) return;
    let frame = requestAnimationFrame(function draw() {
      setNow(Date.now());
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
  const [time, hundredths] = stopwatchText(elapsedAt(watch, now));
  return (
    <div role="timer" className="py-8 text-center text-4xl font-medium min-[880px]:py-16 wide:text-5xl">
      <Digits>{time}</Digits>
      <span className="text-[.5em] text-ink-muted">
        <Digits>{hundredths}</Digits>
      </span>
    </div>
  );
}

const button = "flex h-11 min-w-32 items-center justify-center gap-2 rounded-lg font-medium";

/** UC-23, SC-07 "Bấm giờ", with the laps under it, or beside it on computers. */
export function Stopwatch({ modePill }: { modePill: ReactNode }) {
  const t = useTexts();
  const watch = useStopwatch();
  const { fastest, slowest } = lapExtremes(watch.laps);
  const laps = watch.laps.length;
  return (
    <div className={columns}>
      <TimerCard
        label={t.timer.modes.stopwatch}
        modePill={<div className="self-center min-[880px]:self-start wide:self-center">{modePill}</div>}
        className="min-[880px]:flex-[1_1_420px]"
      >
        <Elapsed watch={watch} />
        <div className="flex justify-center gap-3">
          {watch.startedAt === null ? (
            <button type="button" onClick={startStopwatch} className={`${button} bg-ink text-paper`}>
              <Icon name="play" size={16} />
              {t.timer.start}
            </button>
          ) : (
            <>
              <button type="button" onClick={addLap} className={`${button} bg-track`}>
                <Icon name="flag" size={16} />
                {t.timer.lap}
              </button>
              <button type="button" onClick={stopStopwatch} className={`${button} bg-track`}>
                <Icon name="stop" size={16} />
                {t.timer.stop}
              </button>
            </>
          )}
        </div>
      </TimerCard>

      <section
        aria-label={t.timer.laps}
        className={`rise min-w-0 [--turn:1] min-[880px]:flex min-[880px]:min-h-80 min-[880px]:flex-[1_1_340px] min-[880px]:flex-col min-[880px]:gap-1 min-[880px]:rounded-xl min-[880px]:border min-[880px]:border-hairline min-[880px]:bg-surface min-[880px]:p-4 wide:flex-[2_1_0] ${laps ? "" : "hidden"}`}
      >
        <div className="hidden items-center justify-between min-[880px]:flex">
          <b className="text-base">{t.timer.laps}</b>
          <span className="text-sm text-ink-muted">{t.timer.lapCount(laps)}</span>
        </div>
        {laps > 0 ? (
          <div className="min-[880px]:relative min-[880px]:-mr-2 min-[880px]:min-h-60 min-[880px]:flex-1">
            <ul className="border-b border-hairline [scrollbar-width:thin] min-[880px]:absolute min-[880px]:inset-0 min-[880px]:overflow-y-auto min-[880px]:border-b-0 min-[880px]:pr-2">
              {watch.laps
                .map((lap, i) => (
                  <li key={i} className="fade-in flex justify-between border-t border-hairline py-3 text-base">
                    <span>
                      {t.timer.lapNumber(i + 1)} {i === slowest && <b className="text-danger">· {t.timer.slowest}</b>}
                      {i === fastest && <b>· {t.timer.fastest}</b>}
                    </span>
                    <span>{stopwatchText(lap).join("")}</span>
                  </li>
                ))
                .reverse()}
            </ul>
          </div>
        ) : (
          <EmptyState icon="flag" className="flex-1 justify-center">
            {t.timer.noLaps}
          </EmptyState>
        )}
      </section>
    </div>
  );
}
