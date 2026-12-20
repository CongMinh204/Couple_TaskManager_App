"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "@/components/ui/icons";
import type { TaskDto } from "@/server/dtos/task";
import { CheckBox, LabelTag, PriorityChip } from "./task-bits";
import { shortDate, timeRange } from "./task-format";
import { highlight } from "@/shared/search";

const SWIPE = 88;

/**
 * SC-02 field 7. Phones swipe left to show Xóa; computers get a trash button on hover and the
 * Delete key while the row has focus (D6).
 */
export function TaskRow({
  task,
  today,
  viewerTimeZone,
  readOnly,
  onToggle,
  onDelete,
  keyword,
}: {
  task: TaskDto;
  today: string;
  viewerTimeZone: string;
  readOnly: boolean;
  onToggle: (done: boolean) => void;
  onDelete: () => void;
  /** Search keyword to highlight in the title (SC-03 field 3). */
  keyword?: string;
}) {
  const done = task.status === "done";
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; from: number; axis?: "h" | "v" } | null>(null);
  const dragged = useRef(false);
  const subDone = task.subtasks.filter((s) => s.isDone).length;

  const onPointerDown = (e: PointerEvent) => {
    if (readOnly || e.pointerType === "mouse") return;
    drag.current = { x: e.clientX, y: e.clientY, from: dx };
    dragged.current = false;
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (!d.axis) {
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) d.axis = "h";
      else if (Math.abs(my) > 8) d.axis = "v";
    }
    if (d.axis === "h") {
      dragged.current = true;
      setDragging(true);
      setDx(Math.max(-SWIPE, Math.min(0, d.from + mx)));
    }
  };
  const onPointerUp = () => {
    if (drag.current?.axis === "h") setDx((v) => (v < -SWIPE / 2 ? -SWIPE : 0));
    drag.current = null;
    setDragging(false);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!readOnly && (e.key === "Delete" || e.key === "Backspace") && e.target === e.currentTarget.querySelector("a")) {
      e.preventDefault();
      onDelete();
    }
  };

  return (
    <li className="group relative overflow-hidden border-t border-hairline first:border-t-0" onKeyDown={onKeyDown}>
      {!readOnly && (
        <button
          type="button"
          tabIndex={dx === 0 ? -1 : 0}
          aria-hidden={dx === 0}
          onClick={onDelete}
          className="absolute inset-y-0 right-0 w-[88px] bg-danger font-semibold text-paper"
        >
          Xóa
        </button>
      )}
      <div
        className="relative flex items-start gap-2.5 bg-paper px-1 py-2.5 transition-transform duration-200 ease-[var(--ease)] [touch-action:pan-y]"
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transitionDuration: dragging ? "0ms" : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (dragged.current) {
            e.preventDefault();
            e.stopPropagation();
            dragged.current = false;
          }
        }}
      >
        <span className="mt-px">
          <CheckBox
            checked={done}
            disabled={readOnly}
            label={done ? `Bỏ đánh dấu xong: ${task.title}` : `Đánh dấu xong: ${task.title}`}
            onChange={onToggle}
          />
        </span>
        <Link
          href={`/tasks/${task.id}`}
          className="flex min-w-0 flex-1 flex-col gap-[5px] rounded outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <span className={`leading-[1.35] font-medium ${done ? "text-ink-muted line-through" : ""}`}>
            {keyword
              ? highlight(task.title, keyword).map((p, i) =>
                  p.match ? (
                    <mark key={i} className="rounded-sm bg-[color-mix(in_srgb,var(--accent-2)_45%,transparent)] text-inherit">
                      {p.text}
                    </mark>
                  ) : (
                    p.text
                  ),
                )
              : task.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
            <PriorityChip priority={task.priority} />
            {task.dueDate !== today && <span>Hạn {shortDate(task.dueDate)}</span>}
            <span>{timeRange(task, viewerTimeZone)}</span>
            {task.label && <LabelTag label={task.label} />}
            {task.subtasks.length > 0 && (
              <span className="inline-flex items-center gap-[3px]">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />
                </svg>
                {subDone}/{task.subtasks.length}
              </span>
            )}
            {task.seriesId && <span aria-label="Lặp lại">↻</span>}
            {task.isPrivate && <span>Riêng tư</span>}
          </span>
        </Link>
        {!readOnly && !done && (
          <Link
            href={`/timer?task=${task.id}`}
            aria-label={`Hẹn giờ cho ${task.title}`}
            className="-my-1.5 grid size-9 flex-none place-items-center rounded-lg text-ink-muted hover:bg-track"
          >
            <Icon name="clock" size={18} />
          </Link>
        )}
        {!readOnly && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Xóa ${task.title}`}
            className="-my-1.5 hidden size-9 flex-none place-items-center rounded-lg text-ink-muted hover:bg-track hover:text-danger min-[880px]:group-focus-within:grid min-[880px]:group-hover:grid"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />
            </svg>
          </button>
        )}
      </div>
    </li>
  );
}
