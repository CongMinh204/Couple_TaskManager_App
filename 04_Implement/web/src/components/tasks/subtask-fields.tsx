"use client";

import { useRef, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import { TASK_LIMITS } from "@/shared/task-schema";

export interface SubtaskRow {
  /** Stays with the row when another one goes, and so does the cursor. */
  key: string;
  id?: string;
  title: string;
  isDone: boolean;
}

let made = 0;
const emptyRow = (): SubtaskRow => ({ key: `new-${++made}`, title: "", isDone: false });

/** The sub-tasks in the form (BR-16). They are ticked in the window of the task; a row without a name is not saved. */
export function SubtaskFields({ rows, onChange }: { rows: SubtaskRow[]; onChange: (rows: SubtaskRow[]) => void }) {
  const t = useTexts();
  const list = useRef<HTMLUListElement>(null);
  const isFull = rows.length >= TASK_LIMITS.subtasks;

  /** Puts the cursor into this row, and makes a new one there unless it is empty already. */
  function write(at: number) {
    if (rows[at]?.title.trim() !== "") {
      if (isFull) return;
      // At once: an iPhone opens the keyboard only for a cursor that comes with the press.
      flushSync(() => onChange([...rows.slice(0, at), emptyRow(), ...rows.slice(at)]));
    }
    list.current?.querySelectorAll("input")[at]?.focus();
  }

  function onKeyDown(e: KeyboardEvent, index: number) {
    // While a word is put together (Chinese, Vietnamese), Enter only ends that.
    if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
    // Not the Enter of the form, which saves.
    e.preventDefault();
    if (rows[index].title.trim()) write(index + 1);
  }

  function remove(index: number) {
    const hadFocus = list.current?.children[index].contains(document.activeElement);
    flushSync(() => onChange(rows.filter((_, i) => i !== index)));
    // To the × of the row that is there now, or to "Thêm việc con".
    if (hadFocus) list.current?.querySelectorAll("button")[index]?.focus();
  }

  const line = "flex h-11 items-center border-t border-hairline first:border-t-0";
  return (
    <ul ref={list} aria-label={t.tasks.subtasks} className="overflow-hidden rounded-[10px] border border-hairline bg-surface">
      {rows.map((row, i) => (
        <li key={row.key} className={`${line} has-[input:focus]:bg-track`}>
          <label className="flex h-full min-w-0 flex-1 cursor-text items-center gap-3 pl-3">
            <span aria-hidden="true" className="grid size-5 flex-none place-items-center text-ink-muted">
              {row.isDone ? <Icon name="check" size={16} strokeWidth={2.2} /> : <span className="size-[5px] rounded-full bg-current" />}
            </span>
            <input
              aria-label={t.tasks.form.subtask(i + 1, row.isDone)}
              autoComplete="off"
              // With "next", Android would go to the next field by itself.
              enterKeyHint="enter"
              placeholder={t.tasks.form.subtaskName}
              value={row.title}
              maxLength={TASK_LIMITS.subtask}
              onChange={(e) => onChange(rows.map((r) => (r.key === row.key ? { ...r, title: e.target.value } : r)))}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`min-w-0 flex-1 bg-transparent text-ellipsis outline-none placeholder:text-ink-muted ${row.isDone ? "text-ink-muted line-through" : ""}`}
            />
          </label>
          <button
            type="button"
            aria-label={t.tasks.form.removeSubtask(i + 1)}
            onClick={() => remove(i)}
            className="grid h-full w-11 flex-none place-items-center text-ink-muted focus-visible:-outline-offset-2"
          >
            <Icon name="close" size={16} />
          </button>
        </li>
      ))}
      <li className={line}>
        <button
          type="button"
          disabled={isFull}
          onClick={() => write(rows.at(-1)?.title.trim() === "" ? rows.length - 1 : rows.length)}
          className="flex h-full w-full items-center gap-3 px-3 font-semibold text-ink-muted focus-visible:-outline-offset-2 disabled:opacity-50"
        >
          <Icon name="plus" />
          {t.tasks.form.addSubtask}
        </button>
      </li>
    </ul>
  );
}
