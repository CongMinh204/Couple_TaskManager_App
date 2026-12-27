"use client";

import { wholeValue } from "@/lib/whole-value";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { DateField } from "@/components/ui/date-field";
import { ConfirmDialog, FormDialog } from "@/components/ui/dialog";
import { Icon, type IconName } from "@/components/ui/icons";
import { SelectField } from "@/components/ui/select-field";
import { Switch } from "@/components/ui/switch";
import { TimeField } from "@/components/ui/time-field";
import { DeviceHint } from "@/components/settings/device-hint";
import { allDayLeadOptions, leadOptions } from "@/components/settings/settings-options";
import { useSession, useSettings } from "@/hooks/use-account";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useCreateTask, useLabels, useUpdateTask } from "@/hooks/use-tasks";
import { named } from "@/i18n/named";
import { useTexts } from "@/i18n/use-texts";
import { addMonths } from "@/lib/calendar";
import { localDate } from "@/lib/task-groups";
import type { DeleteScope, Priority, RepeatType, TaskDto } from "@/server/dtos/task";
import { ApiClientError } from "@/services/api-client";
import { createTaskSchema, TASK_LIMITS, type CreateTaskRequest } from "@/shared/task-schema";
import { SubtaskFields, type SubtaskRow } from "./subtask-fields";
import { PriorityBars } from "./task-bits";
import { allDayLead, clock, labelStroke } from "./task-format";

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
  subtasks: SubtaskRow[];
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

export function formFromTask(task: TaskDto, viewerTz: string): FormState {
  const r = task.recurrence;
  return {
    title: task.title,
    notes: task.notes ?? "",
    dueDate: task.dueDate,
    isAllDay: task.isAllDay,
    startTime: task.startAt ? clock(task.startAt, viewerTz) : "09:00",
    endTime: task.endAt ? clock(task.endAt, viewerTz) : "10:00",
    lead: task.leadMinutes === null ? "" : String(task.leadMinutes),
    repeat: r?.type ?? "",
    repeatEnd: r?.endDate ? "date" : r?.count ? "count" : "never",
    endDate: r?.endDate ?? "",
    count: String(r?.count ?? 5),
    priority: task.priority,
    labelId: task.label?.id ?? null,
    isPrivate: task.isPrivate,
    subtasks: task.subtasks.map((s) => ({ key: s.id, id: s.id, title: s.title, isDone: s.isDone })),
  };
}

/** The reminder that is picked. "Cả ngày" shows it as one of an all-day task, and turned off again as it was. */
function leadOf({ lead, isAllDay }: FormState): number | null {
  const minutes = lead === "" ? null : Number(lead);
  return isAllDay ? allDayLead(minutes) : minutes;
}

export function toRequest(f: FormState): unknown {
  return {
    title: f.title,
    notes: f.notes.trim() ? f.notes : null,
    dueDate: f.dueDate,
    isAllDay: f.isAllDay,
    startTime: f.isAllDay ? null : f.startTime,
    endTime: f.isAllDay ? null : f.endTime,
    leadMinutes: leadOf(f),
    recurrence: f.repeat
      ? {
          type: f.repeat,
          endDate: f.repeatEnd === "date" ? f.endDate || null : null,
          count: f.repeatEnd === "count" ? Number(f.count) || 1 : null,
        }
      : null,
    priority: f.priority,
    labelId: f.labelId,
    isPrivate: f.isPrivate,
    subtasks: f.subtasks.map((s) => s.title.trim()).filter(Boolean),
  };
}

/** How a series ends. Until a day is picked for it, that is a month after the first one. */
export function endOn(f: FormState, repeatEnd: FormState["repeatEnd"]): FormState {
  return { ...f, repeatEnd, endDate: f.endDate || addMonths(f.dueDate, 1) };
}

const REPEATS = ["", "daily", "weekly", "monthly"] as const;
const REPEAT_ENDS = ["never", "date", "count"] as const;

const caption = "text-[13px] font-semibold text-ink-muted";
const errorCls = "text-[13px] font-medium text-danger";
/** A value in an outlined box; pressing it opens the picker. */
const pill = "rounded-md border bg-surface px-2.5 py-[5px] text-[14px] max-[374px]:px-2";
const box = "rounded-[10px] border border-hairline bg-surface";

/** A line of a box, or `alone` a box of one line. */
function Row({ icon, label, alone = false, children }: { icon: IconName; label: ReactNode; alone?: boolean; children: ReactNode }) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2.5 ${alone ? box : "border-t border-hairline"}`}>
      <span className="grid text-ink-muted">
        <Icon name={icon} />
      </span>
      <span className="flex-1">{label}</span>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className={`mb-1.5 ${caption}`}>{title}</div>
      {children}
    </div>
  );
}

/** SC-05 Add / Edit Task (UC-05, UC-06): the same fields everywhere, in two columns on computers. */
export function TaskForm({ initial, task, onClose }: { initial: FormState; task?: TaskDto; onClose: () => void }) {
  const t = useTexts();
  const wide = useMediaQuery("(min-width: 880px)");
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [askScope, setAskScope] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const labels = useLabels();
  const today = localDate(new Date(), useSession().data?.timeZone ?? "UTC");
  const settings = useSettings().data?.settings;
  const weekStart = settings?.weekStart ?? 1;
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
      if (key === "title") e[key] = t.messages.MSG02.task;
      else if (key === "recurrence") e[key] = t.tasks.form.endTooEarly(t.dates.numeric(f.dueDate));
      else e[key] = issue.message === "MSG03" ? t.messages.MSG03 : t.tasks.form.wrongValue;
    }
    setErrors(e);
    return null;
  }

  function onError(err: unknown) {
    const invalid = err instanceof ApiClientError && err.error.status === 400;
    setErrors({ form: invalid ? t.tasks.form.wrongValues : t.messages.MSG04 });
  }

  function save(scope?: DeleteScope) {
    const body = validate();
    if (!body) return;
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

  const name = (
    <div>
      <label className="flex flex-col gap-1">
        <span className={caption}>{t.tasks.form.name}</span>
        <input
          ref={titleRef}
          autoComplete="off"
          value={f.title}
          maxLength={TASK_LIMITS.title}
          onChange={(e) => set("title", e.target.value)}
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? "title-error" : undefined}
          className="border-b border-outline bg-transparent py-1 text-[20px] font-semibold outline-none focus:border-ink aria-invalid:border-danger"
        />
      </label>
      {errors.title && <p id="title-error" role="alert" className={`pt-1 ${errorCls}`}>{errors.title}</p>}
    </div>
  );
  const notes = (
    <label className="flex flex-col gap-1 min-[880px]:flex-1">
      <span className={caption}>{t.tasks.notes}</span>
      <textarea
        value={f.notes}
        maxLength={TASK_LIMITS.notes}
        placeholder={t.tasks.form.addNotes}
        onChange={(e) => set("notes", e.target.value)}
        // On computers it is as high as the other column leaves room for.
        className="box-content h-14 resize-none placeholder:text-ink-muted rounded-lg border border-outline bg-surface px-3 py-2.5 outline-none focus:border-ink min-[880px]:h-auto min-[880px]:min-h-12 min-[880px]:flex-1"
      />
    </label>
  );
  const subtasks = (
    <Section title={t.tasks.subtasks}>
      <SubtaskFields rows={f.subtasks} onChange={(rows) => set("subtasks", rows)} />
    </Section>
  );
  const timePill = `${pill} ${errors.startTime || errors.endTime ? "border-danger" : "border-outline"}`;
  const when = (
    <div className={`overflow-hidden ${box}`}>
      <Row icon="calendar" label={t.tasks.form.date}>
        <DateField
          label={t.tasks.form.date}
          value={f.dueDate}
          today={today}
          weekStart={weekStart}
          onChange={(v) => set("dueDate", v)}
          className={`${pill} border-outline`}
        />
      </Row>
      <Row icon="sun" label={t.tasks.allDay}>
        <Switch label={t.tasks.allDay} checked={f.isAllDay} onChange={(v) => set("isAllDay", v)} />
      </Row>
      {!f.isAllDay && (
        <Row icon="clock" label={t.tasks.form.time}>
          <TimeField label={t.tasks.form.start} value={f.startTime} onChange={(v) => set("startTime", v)} className={timePill} />
          –
          <TimeField label={t.tasks.form.end} value={f.endTime} onChange={(v) => set("endTime", v)} className={timePill} />
        </Row>
      )}
      {(errors.endTime ?? errors.startTime) && (
        <p role="alert" className={`px-3 pb-2.5 text-right ${errorCls}`}>{errors.endTime ?? errors.startTime}</p>
      )}
      <Row icon="bell" label={t.tasks.lead}>
        <SelectField
          label={t.tasks.lead}
          value={String(leadOf(f) ?? "")}
          options={f.isAllDay ? allDayLeadOptions(t, settings?.allDayReminderTime) : leadOptions(t)}
          onChange={(v) => set("lead", v)}
          className={`${pill} border-outline`}
        />
      </Row>
      {f.lead !== "" && <DeviceHint />}
    </div>
  );
  const repeat = (
    <Section title={t.tasks.repeat}>
      <ChipGroup
        label={t.tasks.repeat}
        value={f.repeat}
        onChange={(v) => set("repeat", v)}
        options={REPEATS.map((r) => ({ value: r, label: t.tasks.repeats[r || "none"] }))}
      />
      {f.repeat && (
        <div className="mt-2.5">
          <Row alone icon="repeat" label={<span className="whitespace-nowrap">{t.tasks.form.repeatEnds}</span>}>
            <span className="flex flex-wrap justify-end gap-2">
              <SelectField
                label={t.tasks.form.repeatEnd}
                value={f.repeatEnd}
                options={named(REPEAT_ENDS, t.tasks.form.ends)}
                onChange={(v) => setF((s) => endOn(s, v as FormState["repeatEnd"]))}
                className={`${pill} border-outline`}
              />
              {f.repeatEnd === "date" && (
                <DateField
                  label={t.tasks.form.lastDay}
                  value={f.endDate}
                  today={today}
                  weekStart={weekStart}
                  onChange={(v) => set("endDate", v)}
                  className={`${pill} ${errors.recurrence ? "border-danger" : "border-outline"}`}
                />
              )}
              {f.repeatEnd === "count" && (
                <label className={`${pill} cursor-text border-outline focus-within:border-ink`}>
                  <input
                    aria-label={t.tasks.form.times}
                    inputMode="numeric"
                    autoComplete="off"
                    value={f.count}
                    {...wholeValue}
                    onChange={(e) => set("count", e.target.value.replace(/\D/g, "").slice(0, 3))}
                    onBlur={() => set("count", String(Number(f.count) || 1))}
                    style={{ width: `${Math.max(f.count.length, 1)}ch` }}
                    className="bg-transparent text-right outline-none"
                  />{" "}
                  {t.tasks.form.timeWord(Number(f.count))}
                </label>
              )}
            </span>
          </Row>
        </div>
      )}
      {errors.recurrence && <p role="alert" className={`pt-1.5 ${errorCls}`}>{errors.recurrence}</p>}
    </Section>
  );
  const priority = (
    <Section title={t.tasks.priority}>
      <ChipGroup
        label={t.tasks.priority}
        value={f.priority}
        onChange={(v) => set("priority", v)}
        options={(["high", "medium", "low"] as const).map((p) => ({
          value: p,
          label: t.tasks.priorities[p],
          icon: () => <PriorityBars priority={p} />,
        }))}
      />
    </Section>
  );
  const label = (
    <Section title={t.tasks.label}>
      <ChipGroup
        label={t.tasks.label}
        value={f.labelId ?? ""}
        onChange={(v) => set("labelId", v || null)}
        options={[
          { value: "", label: t.tasks.noLabel },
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
  );
  const secret = (
    <Row
      alone
      icon="lock"
      label={
        <>
          {t.tasks.private}
          <span className="block text-[12px] text-ink-muted">{t.tasks.privateHint}</span>
        </>
      }
    >
      <Switch label={t.tasks.private} checked={f.isPrivate} onChange={(v) => set("isPrivate", v)} />
    </Row>
  );
  const column = "flex min-w-0 flex-col gap-3.5";

  return (
    <FormDialog
      title={task ? t.tasks.edit : t.tasks.add}
      width="min-[880px]:w-[920px]"
      saving={create.isPending || update.isPending}
      onClose={onClose}
      onSave={() => save()}
    >
      {errors.form && <p role="alert" className={`text-center ${errorCls}`}>{errors.form}</p>}
      {wide ? (
        <div className="grid grid-cols-2 gap-7">
          <div className={column}>
            {name}
            {notes}
            {subtasks}
            {label}
          </div>
          <div className={column}>
            {when}
            {repeat}
            {priority}
            {secret}
          </div>
        </div>
      ) : (
        <>
          {name}
          {notes}
          {subtasks}
          {when}
          {repeat}
          {priority}
          {label}
          {secret}
        </>
      )}

      <ConfirmDialog open={askScope} onClose={() => setAskScope(false)}>
        <h3 className="text-[17px] font-bold">{t.tasks.form.editRepeating}</h3>
        <Button variant="secondary" onClick={() => (setAskScope(false), save("this"))}>
          {t.messages.MSG06.once}
        </Button>
        <Button onClick={() => (setAskScope(false), save("series"))}>{t.messages.MSG06.series}</Button>
        <button type="button" className="h-10 text-sm font-semibold text-ink-muted" onClick={() => setAskScope(false)}>
          {t.common.cancel}
        </button>
      </ConfirmDialog>
    </FormDialog>
  );
}
