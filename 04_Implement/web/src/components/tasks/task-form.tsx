"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { LEAD_OPTIONS } from "@/components/settings/settings-options";
import { message } from "@/constants/messages";
import { useCreateTask, useLabels, useUpdateTask } from "@/hooks/use-tasks";
import type { DeleteScope, Priority, RepeatType, TaskDto } from "@/server/dtos/task";
import { ApiClientError } from "@/services/api-client";
import { createTaskSchema, TASK_LIMITS, type CreateTaskRequest } from "@/shared/task-schema";
import { clock, labelColor, PRIORITY_LABELS } from "./task-format";

interface FormState {
  title: string;
  notes: string;
  dueDate: string;
  isAllDay: boolean;
  startTime: string;
  endTime: string;
  lead: string;
  repeat: RepeatType | "";
  repeatEnd: "never" | "date" | "count";
  endDate: string;
  count: string;
  priority: Priority;
  labelId: string | null;
  isPrivate: boolean;
  subtasks: { id?: string; title: string; isDone: boolean }[];
}

export function emptyForm(dueDate: string, defaultLead: number | null): FormState {
  return {
    title: "",
    notes: "",
    dueDate,
    isAllDay: true,
    startTime: "09:00",
    endTime: "10:00",
    lead: defaultLead === null ? "" : String(defaultLead),
    repeat: "",
    repeatEnd: "never",
    endDate: "",
    count: "5",
    priority: "medium",
    labelId: null,
    isPrivate: false,
    subtasks: [],
  };
}

export function formFromTask(t: TaskDto, viewerTz: string): FormState {
  const r = t.recurrence;
  return {
    title: t.title,
    notes: t.notes ?? "",
    dueDate: t.dueDate,
    isAllDay: t.isAllDay,
    startTime: t.startAt ? clock(t.startAt, viewerTz) : "09:00",
    endTime: t.endAt ? clock(t.endAt, viewerTz) : "10:00",
    lead: t.leadMinutes === null ? "" : String(t.leadMinutes),
    repeat: r?.type ?? "",
    repeatEnd: r?.endDate ? "date" : r?.count ? "count" : "never",
    endDate: r?.endDate ?? "",
    count: String(r?.count ?? 5),
    priority: t.priority,
    labelId: t.label?.id ?? null,
    isPrivate: t.isPrivate,
    subtasks: t.subtasks.map((s) => ({ id: s.id, title: s.title, isDone: s.isDone })),
  };
}

function toRequest(f: FormState): unknown {
  return {
    title: f.title,
    notes: f.notes.trim() ? f.notes : null,
    dueDate: f.dueDate,
    isAllDay: f.isAllDay,
    startTime: f.isAllDay ? null : f.startTime,
    endTime: f.isAllDay ? null : f.endTime,
    leadMinutes: f.lead === "" ? null : Number(f.lead),
    recurrence: f.repeat
      ? {
          type: f.repeat,
          endDate: f.repeatEnd === "date" ? f.endDate || null : null,
          count: f.repeatEnd === "count" ? Number(f.count) || null : null,
        }
      : null,
    priority: f.priority,
    labelId: f.labelId,
    isPrivate: f.isPrivate,
    subtasks: f.subtasks.map((s) => s.title.trim()).filter(Boolean),
  };
}

const field = "rounded-[10px] border border-hairline bg-surface";
const inputCls = "w-full bg-transparent outline-none placeholder:text-ink-muted";
const segBtn =
  "h-9 min-w-0 flex-1 whitespace-nowrap rounded-md px-1 text-[12.5px] font-medium text-ink-muted aria-pressed:bg-paper aria-pressed:text-ink aria-pressed:shadow-sm";

function Line({ label, children, htmlFor }: { label: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex min-h-[46px] items-center gap-3 border-t border-hairline px-3.5 py-1.5 first:border-t-0">
      <label htmlFor={htmlFor} className="flex-1 text-sm">
        {label}
      </label>
      {children}
    </div>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-lg bg-track p-1">
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={segBtn}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** SC-05 Add / Edit Task (UC-05, UC-06). */
export function TaskForm({ initial, task }: { initial: FormState; task?: TaskDto }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [askScope, setAskScope] = useState(false);
  const labels = useLabels();
  const create = useCreateTask();
  const update = useUpdateTask(task?.id ?? "");
  const saving = create.isPending || update.isPending;
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));

  function validate(): CreateTaskRequest | null {
    const parsed = createTaskSchema.safeParse(toRequest(f));
    if (parsed.success) {
      setErrors({});
      return parsed.data;
    }
    const e: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] === "recurrence" ? "recurrence" : String(issue.path[0]);
      if (!e[key]) e[key] = key === "title" ? message("MSG02", { field: "tên việc" }) : issue.message === "MSG03" ? message("MSG03") : "Giá trị chưa hợp lệ.";
    }
    setErrors(e);
    return null;
  }

  function onError(err: unknown) {
    if (err instanceof ApiClientError && err.error.status === 400) {
      setErrors({ form: "Giá trị chưa hợp lệ, vui lòng kiểm tra lại." });
    } else {
      setErrors({ form: message("MSG04") });
    }
  }

  function save(scope?: DeleteScope) {
    const body = validate();
    if (!body) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setErrors({ form: message("MSG04") });
      return;
    }
    if (!task) {
      create.mutate(body, { onSuccess: () => router.push("/tasks"), onError });
      return;
    }
    if (task.seriesId && !scope) {
      setAskScope(true);
      return;
    }
    const { subtasks: _names, ...fields } = body;
    void _names;
    update.mutate(
      {
        fields,
        scope: scope ?? "this",
        subtasks: f.subtasks.filter((s) => s.title.trim()).map((s) => ({ id: s.id, title: s.title.trim(), isDone: s.isDone })),
      },
      { onSuccess: () => router.replace(`/tasks/${task.id}`), onError },
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-3.5 px-[18px] pt-5 pb-12">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="flex flex-col gap-3.5"
      >
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => router.back()} aria-label="Đóng" className="grid size-10 place-items-center rounded-lg text-xl hover:bg-track">
            ×
          </button>
          <h1 className="flex-1 text-center text-[17px] font-bold">{task ? "Sửa việc" : "Thêm việc"}</h1>
          <button type="submit" disabled={saving} aria-label="Lưu" className="grid size-10 place-items-center rounded-lg bg-ink text-paper disabled:opacity-50">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </button>
        </div>

        {errors.form && <p role="alert" className="text-center text-sm font-medium text-danger">{errors.form}</p>}

        <div className={`${field} px-3.5 py-2.5`}>
          <label htmlFor="task-title" className="text-xs font-semibold text-ink-muted">
            Tên việc *
          </label>
          <input
            id="task-title"
            autoFocus={!task}
            value={f.title}
            maxLength={TASK_LIMITS.title}
            onChange={(e) => set("title", e.target.value)}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
            className={`${inputCls} pt-0.5 text-base font-semibold`}
          />
          {errors.title && <p id="title-error" className="pt-1 text-[13px] text-danger">{errors.title}</p>}
        </div>

        <div className={`${field} px-3.5 py-2.5`}>
          <label htmlFor="task-notes" className="text-xs font-semibold text-ink-muted">
            Ghi chú
          </label>
          <textarea id="task-notes" rows={2} value={f.notes} maxLength={TASK_LIMITS.notes} onChange={(e) => set("notes", e.target.value)} className={`${inputCls} resize-y pt-0.5 text-sm`} />
        </div>

        <div className={field}>
          <Line label="Ngày" htmlFor="task-date">
            <input id="task-date" type="date" required value={f.dueDate} onChange={(e) => e.target.value && set("dueDate", e.target.value)} className="bg-transparent text-sm outline-none" />
          </Line>
          <Line label="Cả ngày">
            <Switch label="Cả ngày" checked={f.isAllDay} onChange={(v) => set("isAllDay", v)} />
          </Line>
          {!f.isAllDay && (
            <Line label="Giờ">
              <span className="flex items-center gap-1.5 text-sm">
                <input type="time" aria-label="Bắt đầu" value={f.startTime} onChange={(e) => set("startTime", e.target.value)} className="bg-transparent outline-none" />
                –
                <input type="time" aria-label="Kết thúc" value={f.endTime} onChange={(e) => set("endTime", e.target.value)} aria-invalid={!!errors.endTime || !!errors.startTime} className="bg-transparent outline-none" />
              </span>
            </Line>
          )}
          {(errors.endTime || errors.startTime) && (
            <p role="alert" className="px-3.5 pb-2 text-[13px] text-danger">{errors.endTime ?? errors.startTime}</p>
          )}
          <Line label="Nhắc trước" htmlFor="task-lead">
            <select id="task-lead" value={f.lead} onChange={(e) => set("lead", e.target.value)} className="cursor-pointer bg-transparent text-right text-sm text-ink-muted outline-none">
              {LEAD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Line>
        </div>

        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-xs font-semibold text-ink-muted">Lặp lại</h2>
          <Segmented
            label="Lặp lại"
            value={f.repeat}
            onChange={(v) => set("repeat", v)}
            options={[["", "Không lặp"], ["daily", "Hằng ngày"], ["weekly", "Hằng tuần"], ["monthly", "Hằng tháng"]]}
          />
          {f.repeat && (
            <div className={`${field} flex flex-col gap-2 p-2`}>
              <Segmented
                label="Kết thúc lặp"
                value={f.repeatEnd}
                onChange={(v) => set("repeatEnd", v)}
                options={[["never", "Không bao giờ"], ["date", "Đến ngày"], ["count", "Sau N lần"]]}
              />
              {f.repeatEnd === "date" && (
                <input type="date" aria-label="Lặp đến ngày" min={f.dueDate} value={f.endDate} onChange={(e) => set("endDate", e.target.value)} className="h-10 rounded-md bg-paper px-2 text-sm outline-none" />
              )}
              {f.repeatEnd === "count" && (
                <label className="flex items-center gap-2 px-1 text-sm">
                  Sau
                  <input type="number" min={1} max={999} value={f.count} onChange={(e) => set("count", e.target.value)} className="h-10 w-20 rounded-md bg-paper px-2 outline-none" />
                  lần
                </label>
              )}
              {errors.recurrence && <p role="alert" className="px-1 text-[13px] text-danger">{errors.recurrence}</p>}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-xs font-semibold text-ink-muted">Ưu tiên</h2>
          <Segmented
            label="Ưu tiên"
            value={f.priority}
            onChange={(v) => set("priority", v)}
            options={(["high", "medium", "low"] as const).map((p) => [p, PRIORITY_LABELS[p]])}
          />
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-xs font-semibold text-ink-muted">Nhãn</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Nhãn">
            {[{ id: null, name: "Không có", color: "" }, ...(labels.data ?? [])].map((l) => (
              <button
                key={l.id ?? "none"}
                type="button"
                aria-pressed={f.labelId === l.id}
                onClick={() => set("labelId", l.id)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-track px-3 text-[13px] font-medium aria-pressed:bg-ink aria-pressed:text-paper"
              >
                {l.id && <span className="size-2 rounded-full" style={{ background: labelColor(l.color) }} />}
                {l.name}
              </button>
            ))}
          </div>
        </section>

        <div className={field}>
          <div className="flex items-center gap-3 px-3.5 py-2.5">
            <div className="flex-1">
              <div className="text-sm">Riêng tư</div>
              <div className="text-xs text-ink-muted">Người ấy sẽ không thấy việc này</div>
            </div>
            <Switch label="Riêng tư" checked={f.isPrivate} onChange={(v) => set("isPrivate", v)} />
          </div>
        </div>

        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-xs font-semibold text-ink-muted">Việc con</h2>
          <ul className={field}>
            {f.subtasks.map((s, i) => (
              <li key={s.id ?? `new-${i}`} className="flex items-center gap-2 border-b border-hairline px-3.5 py-1.5">
                <input
                  aria-label={`Việc con ${i + 1}`}
                  value={s.title}
                  maxLength={TASK_LIMITS.subtask}
                  onChange={(e) => set("subtasks", f.subtasks.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  className={`${inputCls} h-9 text-sm`}
                />
                <button
                  type="button"
                  aria-label={`Bỏ việc con ${i + 1}`}
                  onClick={() => set("subtasks", f.subtasks.filter((_, j) => j !== i))}
                  className="grid size-8 place-items-center rounded-md text-ink-muted hover:bg-track"
                >
                  ×
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                disabled={f.subtasks.length >= TASK_LIMITS.subtasks}
                onClick={() => set("subtasks", [...f.subtasks, { title: "", isDone: false }])}
                className="flex h-11 w-full items-center gap-2 px-3.5 text-sm font-semibold text-ink-muted disabled:opacity-50"
              >
                + Thêm việc con
              </button>
            </li>
          </ul>
        </section>
      </form>

      <ConfirmDialog open={askScope} onClose={() => setAskScope(false)}>
        <h3 className="text-[17px] font-bold">Sửa việc lặp lại</h3>
        <Button variant="secondary" onClick={() => (setAskScope(false), save("this"))}>
          Chỉ lần này
        </Button>
        <Button onClick={() => (setAskScope(false), save("series"))}>Cả chuỗi</Button>
        <button type="button" className="h-10 text-sm font-semibold text-ink-muted" onClick={() => setAskScope(false)}>
          Hủy
        </button>
      </ConfirmDialog>
    </main>
  );
}
