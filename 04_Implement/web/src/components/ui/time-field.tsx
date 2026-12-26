"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTexts } from "@/i18n/use-texts";
import { clockTime, parseClock, shiftClock } from "@/lib/clock";
import { PickerField } from "./picker-field";
import { reveal } from "./popover";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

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
  const opened = useRef(false);
  useLayoutEffect(() => {
    reveal(list.current?.querySelector<HTMLElement>("[aria-pressed=true]"), !opened.current);
    opened.current = true;
  }, [value]);
  return (
    <div className="flex-1">
      <div className="py-1.5 text-center text-[12px] font-semibold text-ink-muted">{label}</div>
      <div
        ref={list}
        role="group"
        aria-label={label}
        className="relative h-[216px] overflow-y-auto overscroll-contain [scrollbar-width:thin]"
      >
        {numbers.map((n) => (
          <button
            key={n}
            type="button"
            // The keyboard has the field above.
            tabIndex={-1}
            aria-pressed={n === value}
            onClick={() => onPick(n)}
            className={`block h-9 w-full rounded-lg ${n === value ? "bg-ink font-bold text-paper" : "font-medium hover:bg-track"}`}
          >
            {String(n).padStart(2, "0")}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Hours and minutes to press, steps of 5; the field above them takes any other minute. */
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
        <Column
          label={t.time.minute}
          numbers={MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort((a, b) => a - b)}
          value={minute}
          onPick={(m) => onDone(clockTime(hour, m))}
        />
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
