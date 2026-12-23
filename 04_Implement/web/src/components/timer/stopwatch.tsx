"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { addLap, elapsedAt, startStopwatch, stopStopwatch, useStopwatch, type StopwatchState } from "@/hooks/use-stopwatch";
import { lapExtremes, stopwatchText } from "@/lib/timer";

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
    <div role="timer" className="pt-7 pb-2 text-center text-[56px] leading-none font-semibold tracking-[-0.03em]">
      {time}
      <span className="text-[28px] text-ink-muted">{hundredths}</span>
    </div>
  );
}

const button = "flex h-[50px] min-w-[128px] items-center justify-center gap-2 rounded-[14px] font-semibold";

/** UC-23, SC-07 "Bấm giờ". */
export function Stopwatch() {
  const watch = useStopwatch();
  const { fastest, slowest } = lapExtremes(watch.laps);
  return (
    <>
      <Elapsed watch={watch} />
      <div className="flex justify-center gap-2.5">
        {watch.startedAt === null ? (
          <button type="button" onClick={startStopwatch} className={`${button} bg-ink text-paper`}>
            <Icon name="play" size={16} />
            Bắt đầu
          </button>
        ) : (
          <>
            <button type="button" onClick={addLap} className={`${button} bg-track`}>
              <Icon name="flag" size={16} />
              Vòng
            </button>
            <button type="button" onClick={stopStopwatch} className={`${button} bg-track`}>
              <Icon name="stop" size={16} />
              Dừng
            </button>
          </>
        )}
      </div>
      {watch.laps.length > 0 && (
        <ul aria-label="Các vòng" className="border-b border-hairline">
          {watch.laps
            .map((lap, i) => (
              <li key={i} className="flex justify-between border-t border-hairline px-1 py-3 text-[14px]">
                <span>
                  Vòng {i + 1} {i === slowest && <b className="text-danger">· chậm nhất</b>}
                  {i === fastest && <b>· nhanh nhất</b>}
                </span>
                <span>{stopwatchText(lap).join("")}</span>
              </li>
            ))
            .reverse()}
        </ul>
      )}
    </>
  );
}
