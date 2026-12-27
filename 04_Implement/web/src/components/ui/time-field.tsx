"use client";

import { wholeValue } from "@/lib/whole-value";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTexts } from "@/i18n/use-texts";
import { clockTime, parseClock, shiftClock } from "@/lib/clock";
import { PickerField } from "./picker-field";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

/** Pixels of a number in a wheel; five show, and the band of the one that is set stands in the middle. */
const ROW = 44;

function Column({
  label,
  numbers,
  value,
  onPick,
}: {
  label: string;
  numbers: number[];
  value: number;
  onPick: (n: number) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  // What the wheel said itself: it is not to be moved there again while it still turns.
  const told = useRef<number>(undefined);
  useLayoutEffect(() => {
    if (told.current === value || !list.current) return;
    told.current = value;
    list.current.scrollTop = numbers.indexOf(value) * ROW;
  }, [value, numbers]);
  return (
    <div className="flex-1">
      <div className="py-1.5 text-center text-[12px] font-semibold text-ink-muted">{label}</div>
      <div className="relative">
        <div aria-hidden className="absolute inset-x-0 top-[88px] h-11 rounded-lg bg-ink" />
        <div
          ref={list}
          role="group"
          aria-label={label}
          onScroll={(e) => {
            const n = numbers[Math.max(0, Math.min(numbers.length - 1, Math.round(e.currentTarget.scrollTop / ROW)))];
            if (n === told.current) return;
            told.current = n;
            onPick(n);
          }}
          className="relative h-[220px] snap-y snap-mandatory overflow-y-auto overscroll-contain py-[88px] [scrollbar-width:none]"
        >
          {numbers.map((n) => (
            <button
              key={n}
              type="button"
              // The keyboard has the field above.
              tabIndex={-1}
              aria-pressed={n === value}
              onClick={() =>
                list.current?.scrollTo({
                  top: numbers.indexOf(n) * ROW,
                  behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                })
              }
              className={`block h-11 w-full snap-center ${n === value ? "font-bold text-paper" : "font-medium"}`}
            >
              {String(n).padStart(2, "0")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Wheels of hours and of minutes in steps of 5; the field above them takes any other minute. */
function TimePicker({
  label,
  value,
  onChange,
  onDone,
}: {
  label: string;
  value: string;
  onChange: (time: string) => void;
  onDone: (time: string) => void;
}) {
  const t = useTexts();
  const [text, setText] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  // Not on phones, where it would open the keyboard over the picker.
  useLayoutEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    input.current?.focus({ preventScroll: true });
    input.current?.select();
  }, []);

  const [hour, minute] = value.split(":").map(Number);
  // A typed minute between the steps keeps its row, so that the others do not move under the finger.
  const [minutes, setMinutes] = useState(MINUTES);
  if (!minutes.includes(minute)) setMinutes([...minutes, minute].sort((a, b) => a - b));
  const show = (time: string) => {
    setText(time);
    onChange(time);
  };
  return (
    <div className="w-[168px] min-w-full">
      <input
        ref={input}
        aria-label={t.time.typed(label)}
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        value={text}
        {...wholeValue}
        onChange={(e) => {
          setText(e.target.value);
          const time = parseClock(e.target.value);
          if (time) onChange(time);
        }}
        onBlur={() => setText(value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            // Not the form's Enter, which saves.
            e.preventDefault();
            onDone(value);
          } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            show(shiftClock(value, e.key === "ArrowUp" ? 5 : -5));
          }
        }}
        className="h-10 w-full rounded-lg border border-outline bg-surface text-center text-[16px] font-semibold outline-none focus:border-ink"
      />
      <div className="flex gap-2 pt-1">
        <Column label={t.time.hour} numbers={HOURS} value={hour} onPick={(h) => show(clockTime(h, minute))} />
        <Column label={t.time.minute} numbers={minutes} value={minute} onPick={(m) => show(clockTime(hour, m))} />
      </div>
    </div>
  );
}

/**
 * A time of the day, "HH:mm". It changes when the picker closes; Esc keeps the old one. With `none`, the name of
 * having no time (""), it can also be left out; opening it then starts at 09:00.
 */
export function TimeField({
  label,
  value,
  none,
  onChange,
  className,
  after,
}: {
  label: string;
  value: string;
  none?: string;
  onChange: (time: string) => void;
  className: string;
  after?: ReactNode;
}) {
  const [draft, setDraft] = useState<string>();
  const shown = draft ?? value;
  const finish = (time: string) => {
    if (time !== value) onChange(time);
    setDraft(undefined);
  };
  return (
    <PickerField
      label={label}
      text={shown || none || ""}
      after={after}
      className={className}
      onOpen={() => setDraft(value || "09:00")}
      onClose={(cancel) => finish(cancel ? value : shown)}
    >
      {(close) => {
        const pick = (time: string) => {
          finish(time);
          close();
        };
        return (
          <>
            <TimePicker label={label} value={shown} onChange={setDraft} onDone={pick} />
            {none && (
              <button
                type="button"
                onClick={() => pick("")}
                className="mt-2 h-10 w-full rounded-lg bg-track text-[13px] font-semibold min-[880px]:h-9"
              >
                {none}
              </button>
            )}
          </>
        );
      }}
    </PickerField>
  );
}
