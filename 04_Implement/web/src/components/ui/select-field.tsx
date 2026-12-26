"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTexts } from "@/i18n/use-texts";
import { foldSearch } from "@/shared/search";
import { Icon } from "./icons";
import { Popover, reveal } from "./popover";

export interface SelectOption {
  value: string;
  label: string;
  /** Options next to each other with the same group get its name over them. */
  group?: string;
  /** What `label` is written in, if not in the language of the app. */
  lang?: string;
}

/** Longer lists have a field to find an option. */
const FIND_FROM = 12;

/**
 * One option out of a list. The caller gives the look of the closed field; the focus stays on it, or in "Tìm". `inMenu`:
 * it is a row of a `Menu`, whose arrow keys go from row to row until the list is open.
 */
export function SelectField({
  label,
  value,
  options,
  onChange,
  className,
  after,
  side,
  minWidth,
  inMenu = false,
  children,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  className: string;
  /** Shown after the picked option, like the arrow of the settings. */
  after?: ReactNode;
  /** These two as for Popover. */
  side?: "left" | "right";
  minWidth?: number;
  inMenu?: boolean;
  /** What the closed field shows, if not just the picked option. */
  children?: ReactNode;
}) {
  const t = useTexts();
  const id = useId();
  const field = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState("");
  const [active, setActive] = useState(0);

  const long = options.length >= FIND_FROM;
  const shown = find ? options.filter((o) => foldSearch(o.label).includes(foldSearch(find.trim()))) : options;

  useLayoutEffect(() => {
    if (!open) return;
    reveal(list.current?.querySelector<HTMLElement>("[aria-selected=true]"), true);
    // Not on phones, where it would open the keyboard over the list.
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
  }, [open]);

  const show = () => {
    setFind("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const pick = (option: SelectOption | undefined) => {
    setOpen(false);
    if (option && option.value !== value) onChange(option.value);
  };
  const go = (to: number) => {
    const next = Math.min(Math.max(to, 0), shown.length - 1);
    setActive(next);
    reveal(list.current?.querySelectorAll<HTMLElement>("[role=option]")[next]);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (inMenu) {
      if (!open) return;
      e.stopPropagation();
    }
    const to = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: active + 8, PageUp: active - 8 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      if (open) go(to);
      else show();
    } else if (open && !long && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      go(e.key === "Home" ? 0 : shown.length - 1);
    }
  };
  const optionId = open && shown[active] ? `${id}-${active}` : undefined;

  return (
    <>
      <button
        ref={field}
        type="button"
        role={inMenu ? "menuitem" : "combobox"}
        aria-label={inMenu ? undefined : label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={long || inMenu ? undefined : optionId}
        onKeyDown={onKeyDown}
        // Enter and Space on the open list are clicks without a pointer: they take the option.
        onClick={(e) => (!open ? show() : e.detail === 0 ? pick(shown[active]) : setOpen(false))}
        className={className}
      >
        {children ?? <span className="min-w-0 truncate">{options.find((o) => o.value === value)?.label}</span>}
        {after}
      </button>
      {open && (
        <Popover field={field} side={side} minWidth={minWidth} onClose={() => setOpen(false)}>
          <div className="-m-1.5 max-w-[min(520px,100vw-28px)]">
            {long && (
              <input
                ref={input}
                role="combobox"
                aria-label={t.fields.findIn(label)}
                aria-expanded
                aria-controls={id}
                aria-activedescendant={optionId}
                autoComplete="off"
                placeholder={t.fields.find}
                value={find}
                onChange={(e) => {
                  setFind(e.target.value);
                  setActive(0);
                  if (list.current) list.current.scrollTop = 0;
                }}
                onKeyDown={(e) => {
                  onKeyDown(e);
                  if (e.key !== "Enter") return;
                  // Not the form's Enter, which saves.
                  e.preventDefault();
                  if (shown[active]) pick(shown[active]);
                }}
                className="mb-1.5 h-10 w-full rounded-lg border border-outline bg-surface px-3 outline-none placeholder:text-ink-muted focus:border-ink"
              />
            )}
            <ul
              ref={list}
              id={id}
              role="listbox"
              aria-label={label}
              className="relative max-h-[min(320px,50dvh)] overflow-y-auto overscroll-contain [scrollbar-width:thin]"
            >
              {shown.map((o, i) => (
                <Fragment key={o.value}>
                  {o.group && o.group !== shown[i - 1]?.group && (
                    <li role="presentation" className="px-2.5 pt-2.5 pb-1 text-[12px] font-semibold text-ink-muted">
                      {o.group}
                    </li>
                  )}
                  <li
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={o.value === value}
                    onClick={() => pick(o)}
                    onPointerMove={() => i !== active && setActive(i)}
                    className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 min-[880px]:min-h-9 ${
                      i === active ? "bg-track" : ""
                    } ${o.value === value ? "font-semibold" : ""}`}
                  >
                    <span lang={o.lang} className="min-w-0 flex-1 break-words">
                      {o.label}
                    </span>
                    <Icon name="check" size={16} className={o.value === value ? "" : "invisible"} />
                  </li>
                </Fragment>
              ))}
              {shown.length === 0 && (
                <li role="presentation" className="px-2.5 py-3 text-ink-muted">
                  {t.fields.noOption}
                </li>
              )}
            </ul>
          </div>
        </Popover>
      )}
    </>
  );
}
