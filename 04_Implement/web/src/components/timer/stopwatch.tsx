"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Digits } from "@/components/ui/digits";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { addLap, elapsedAt, startStopwatch, stopStopwatch, useStopwatch, type StopwatchState } from "@/hooks/use-stopwatch";
import { useTexts } from "@/i18n/use-texts";
import { lapExtremes, stopwatchText } from "@/lib/timer";
import { TimerCard } from "./timer-card";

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
    <div role="timer" className="pt-7 pb-2 text-center text-[56px] leading-none font-semibold tracking-[-0.03em] wide:py-14 wide:text-[96px]">
      <Digits>{time}</Digits>
      <span className="text-[.5em] text-ink-muted">
        <Digits>{hundredths}</Digits>
      </span>
    </div>
  );
}

const button = "flex h-[50px] min-w-[128px] items-center justify-center gap-2 rounded-[14px] font-semibold";

/** UC-23, SC-07 "Bấm giờ", with the laps under it, or beside it on wide windows. */
export function Stopwatch({ modePill }: { modePill: ReactNode }) {
  const t = useTexts();
  const watch = useStopwatch();
  const { fastest, slowest } = lapExtremes(watch.laps);
  const laps = watch.laps.length;
  return (
    <div className="flex flex-col gap-3.5 wide:flex-1 wide:flex-row wide:gap-5">
      <TimerCard label={t.timer.modes.stopwatch} modePill={<div className="self-center">{modePill}</div>}>
        <Elapsed watch={watch} />
        <div className="flex justify-center gap-2.5">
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
        className={`rise min-w-0 [--turn:1] wide:flex wide:flex-[2_1_0] wide:flex-col wide:gap-1 wide:rounded-[10px] wide:border wide:border-hairline wide:bg-surface wide:p-4 ${laps ? "" : "hidden"}`}
      >
        <div className="hidden items-center justify-between wide:flex">
          <b className="text-[15px]">{t.timer.laps}</b>
          <span className="text-[13px] text-ink-muted">{t.timer.lapCount(laps)}</span>
        </div>
        {laps > 0 ? (
          <div className="wide:relative wide:-mr-2 wide:min-h-60 wide:flex-1">
            <ul className="border-b border-hairline [scrollbar-width:thin] wide:absolute wide:inset-0 wide:overflow-y-auto wide:border-b-0 wide:pr-2">
              {watch.laps
                .map((lap, i) => (
                  <li key={i} className="fade-in flex justify-between border-t border-hairline px-1 py-3 text-[14px]">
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
