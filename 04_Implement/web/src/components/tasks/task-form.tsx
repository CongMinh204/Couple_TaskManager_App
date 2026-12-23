"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { ConfirmDialog, FormDialog } from "@/components/ui/dialog";
import { Icon, type IconName } from "@/components/ui/icons";
import { Switch } from "@/components/ui/switch";
import { LEAD_OPTIONS } from "@/components/settings/settings-options";
import { message } from "@/constants/messages";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useCreateTask, useLabels, useUpdateTask } from "@/hooks/use-tasks";
import { localDate } from "@/lib/task-groups";
import type { DeleteScope, Priority, RepeatType, TaskDto } from "@/server/dtos/task";
import { ApiClientError } from "@/services/api-client";
import { createTaskSchema, TASK_LIMITS, type CreateTaskRequest } from "@/shared/task-schema";
import { PriorityBars } from "./task-bits";
import { clock, labelStroke, numericDate, PRIORITY_LABELS, REPEAT_LABELS } from "./task-format";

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

/** A new task starts at the next full hour today, and at 09:00 on any other day. */
function defaultTimes(dueDate: string, now: Date, timeZone: string) {
  if (dueDate !== localDate(now, timeZone)) return { startTime: "09:00", endTime: "10:00" };
  const start = Math.min(Number(clock(now.toISOString(), timeZone).slice(0, 2)) + 1, 23);
  const hour = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return { startTime: hour(start), endTime: start === 23 ? "23:59" : hour(start + 1) };
}

export function emptyForm(dueDate: string, defaultLead: number | null, now: Date, timeZone: string): FormState {
  return {
    title: "",
    notes: "",
    dueDate,
    isAllDay: false,
    ...defaultTimes(dueDate, now, timeZone),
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

export function toRequest(f: FormState): unknown {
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

/** The repeat choices of each board, plus the one an edited task already has. */
export function repeatChoices(wide: boolean, current: RepeatType | ""): (RepeatType | "")[] {
  const all = ["", "daily", "weekly", "monthly"] as const;
  return wide ? all.filter((r) => r === "" || r === "weekly" || r === current) : [...all];
}

const caption = "text-[13px] font-semibold text-ink-muted";
const errorCls = "text-[13px] font-medium text-danger";
const pill = "relative rounded-md border bg-surface px-2.5 py-[5px] text-[14px]";
const overlay = "absolute inset-0 size-full cursor-pointer text-base opacity-0";

function Row({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-t border-hairline px-3 py-2.5">
      <span className="grid text-ink-muted">
        <Icon name={icon} />
      </span>
      <span className="flex-1">{label}</span>
      {children}
    </div>
  );
}

/** A value in an outlined box, with the browser's own picker lying invisibly over it. */
function Pill({ text, invalid = false, children }: { text: string; invalid?: boolean; children: ReactNode }) {
  return (
    <span
      className={`${pill} ${invalid ? "border-danger" : "border-outline"} has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}
    >
      {text}
      {children}
    </span>
  );
}

function openPicker(e: MouseEvent<HTMLInputElement>) {
  try {
    e.currentTarget.showPicker();
  } catch {
    // Browsers without showPicker: the field still takes the keyboard.
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className={`mb-1.5 ${caption}`}>{title}</div>
      {children}
    </div>
  );
}

/**
 * SC-05 Add / Edit Task (UC-05, UC-06), as on the boards "Web · Thêm việc" and "SC-05 Thêm / Sửa việc".
 * What a board has no field for (sub-tasks, the end of a series; on computers also all-day and
 * private) keeps the value it had.
 */
export function TaskForm({ initial, task, onClose }: { initial: FormState; task?: TaskDto; onClose: () => void }) {
  const wide = useMediaQuery("(min-width: 880px)");
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [askScope, setAskScope] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const labels = useLabels();
  const create = useCreateTask();
  const update = useUpdateTask(task?.id ?? "");
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));

  // On phones this would open the keyboard over the form.
  useEffect(() => {
    if (wide && !task) titleRef.current?.focus();
  }, [wide, task]);

  function validate(): CreateTaskRequest | null {
    const parsed = createTaskSchema.safeParse(toRequest(f));
    if (parsed.success) {
      setErrors({});
      return parsed.data;
    }
    const e: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (e[key]) continue;
      if (key === "title") e[key] = message("MSG02", { field: "tên việc" });
      else if (key === "recurrence") e[key] = `Việc này lặp đến ngày ${numericDate(f.endDate)}, hãy chọn ngày sớm hơn.`;
      else e[key] = issue.message === "MSG03" ? message("MSG03") : "Giá trị chưa hợp lệ.";
    }
    setErrors(e);
    return null;
  }

  function onError(err: unknown) {
    const invalid = err instanceof ApiClientError && err.error.status === 400;
    setErrors({ form: invalid ? "Giá trị chưa hợp lệ, vui lòng kiểm tra lại." : message("MSG04") });
  }

  function save(scope?: DeleteScope) {
    const body = validate();
    if (!body) return;
    if (!navigator.onLine) {
      setErrors({ form: message("MSG04") });
      return;
    }
    if (!task) {
      create.mutate(body, { onSuccess: onClose, onError });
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
      { onSuccess: onClose, onError },
    );
  }

  const priority = (
    <Section title="Ưu tiên">
      <ChipGroup
        label="Ưu tiên"
        value={f.priority}
        onChange={(v) => set("priority", v)}
        options={(["high", "medium", "low"] as const).map((p) => ({
          value: p,
          label: PRIORITY_LABELS[p],
          icon: () => <PriorityBars priority={p} />,
        }))}
      />
    </Section>
  );
  const repeat = (
    <Section title="Lặp lại">
      <ChipGroup
        label="Lặp lại"
        value={f.repeat}
        onChange={(v) => set("repeat", v)}
        options={repeatChoices(wide, initial.repeat).map((r) => ({ value: r, label: r ? REPEAT_LABELS[r] : "Không lặp" }))}
      />
      {errors.recurrence && <p role="alert" className={`pt-1.5 ${errorCls}`}>{errors.recurrence}</p>}
    </Section>
  );

  return (
    <FormDialog
      title={task ? "Sửa việc" : "Thêm việc"}
      saving={create.isPending || update.isPending}
      onClose={onClose}
      onSave={() => save()}
    >
      {errors.form && <p role="alert" className={`text-center ${errorCls}`}>{errors.form}</p>}

      <div>
        <label className="flex flex-col gap-1">
          <span className={caption}>Tên việc *</span>
          <input
            ref={titleRef}
            value={f.title}
            maxLength={TASK_LIMITS.title}
            onChange={(e) => set("title", e.target.value)}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
            className="border-b border-outline bg-transparent py-1 text-[20px] font-semibold outline-none aria-invalid:border-danger"
          />
        </label>
        {errors.title && <p id="title-error" role="alert" className={`pt-1 ${errorCls}`}>{errors.title}</p>}
      </div>

      <label className="flex flex-col gap-1">
        <span className={caption}>Ghi chú</span>
        <textarea
          value={f.notes}
          maxLength={TASK_LIMITS.notes}
          placeholder="Thêm ghi chú"
          onChange={(e) => set("notes", e.target.value)}
          className="box-content h-14 resize-none placeholder:text-ink-muted rounded-lg border border-outline bg-surface px-3 py-2.5 outline-none min-[880px]:h-12"
        />
      </label>

      <div className="overflow-hidden rounded-[10px] border border-hairline bg-surface">
        <Row icon="calendar" label="Ngày">
          <Pill text={numericDate(f.dueDate)}>
            <input
              type="date"
              aria-label="Ngày"
              value={f.dueDate}
              onClick={openPicker}
              onChange={(e) => e.target.value && set("dueDate", e.target.value)}
              className={overlay}
            />
          </Pill>
        </Row>
        {!wide && (
          <Row icon="sun" label="Cả ngày">
            <Switch label="Cả ngày" checked={f.isAllDay} onChange={(v) => set("isAllDay", v)} />
          </Row>
        )}
        {!f.isAllDay && (
          <Row icon="clock" label="Giờ">
            <Pill text={f.startTime} invalid={!!errors.startTime || !!errors.endTime}>
              <input
                type="time"
                aria-label="Bắt đầu"
                value={f.startTime}
                onClick={openPicker}
                onChange={(e) => e.target.value && set("startTime", e.target.value)}
                className={overlay}
              />
            </Pill>
            –
            <Pill text={f.endTime} invalid={!!errors.startTime || !!errors.endTime}>
              <input
                type="time"
                aria-label="Kết thúc"
                value={f.endTime}
                onClick={openPicker}
                onChange={(e) => e.target.value && set("endTime", e.target.value)}
                className={overlay}
              />
            </Pill>
          </Row>
        )}
        {wide && f.isAllDay && (
          <Row icon="clock" label="Giờ">
            <button type="button" onClick={() => set("isAllDay", false)} className={`${pill} border-outline`}>
              Cả ngày
            </button>
          </Row>
        )}
        {(errors.endTime ?? errors.startTime) && (
          <p role="alert" className={`px-3 pb-2.5 text-right ${errorCls}`}>{errors.endTime ?? errors.startTime}</p>
        )}
        <Row icon="bell" label="Nhắc trước">
          <Pill text={LEAD_OPTIONS.find((o) => o.value === f.lead)?.label ?? ""}>
            <select aria-label="Nhắc trước" value={f.lead} onChange={(e) => set("lead", e.target.value)} className={overlay}>
              {LEAD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Pill>
        </Row>
      </div>

      {wide ? (
        <div className="grid grid-cols-2 gap-3.5">
          {priority}
          {repeat}
        </div>
      ) : (
        <>
          {repeat}
          {priority}
        </>
      )}

      <Section title="Nhãn">
        <ChipGroup
          label="Nhãn"
          value={f.labelId ?? ""}
          onChange={(v) => set("labelId", v || null)}
          options={[
            { value: "", label: "Không có" },
            ...(labels.data ?? []).map((l) => ({
              value: l.id,
              label: l.name,
              icon: (selected: boolean) => (
                <Icon name="tag" size={13} strokeWidth={2.2} stroke={selected ? "currentColor" : labelStroke(l.color)} />
              ),
            })),
          ]}
        />
      </Section>

      {!wide && (
        <div className="flex items-center gap-3 rounded-[10px] border border-hairline bg-surface px-3 py-2.5">
          <span className="grid text-ink-muted">
            <Icon name="lock" />
          </span>
          <span className="flex-1">
            Riêng tư
            <span className="block text-[12px] text-ink-muted">Người ấy sẽ không thấy việc này</span>
          </span>
          <Switch label="Riêng tư" checked={f.isPrivate} onChange={(v) => set("isPrivate", v)} />
        </div>
      )}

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
    </FormDialog>
  );
}
