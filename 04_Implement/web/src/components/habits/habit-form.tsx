"use client";

import { wholeValue } from "@/lib/whole-value";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DeviceHint } from "@/components/settings/device-hint";
import { ColorPicker } from "@/components/ui/color-picker";
import { DateField } from "@/components/ui/date-field";
import { FormDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { TimeField } from "@/components/ui/time-field";
import { useSession, useSettings } from "@/hooks/use-account";
import { useHabit, useSaveHabit } from "@/hooks/use-habits";
import { useLeave } from "@/hooks/use-leave";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useTexts } from "@/i18n/use-texts";
import { weekdayHeaders } from "@/lib/calendar";
import { isGone } from "@/lib/error-text";
import { localDate } from "@/lib/task-groups";
import type { HabitDto } from "@/server/dtos/habit";
import { HABIT_ICONS, HABIT_LIMITS, habitSchema } from "@/shared/habit-schema";
import { HabitPicture } from "./habit-ring";

/** What is typed and picked; a missing reminder is "". */
type FormState = Pick<HabitDto, "name" | "icon" | "color" | "weekdays" | "startDate"> & {
  target: string;
  unit: string;
  reminder: string;
};

const emptyForm = (today: string): FormState => ({
  name: "",
  icon: "droplet",
  color: "accent-2",
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  target: "1",
  unit: "",
  reminder: "",
  startDate: today,
});

const formFromHabit = ({ name, icon, color, weekdays, startDate, dailyTarget, unit, reminderTime }: HabitDto): FormState => ({
  name,
  icon,
  color,
  weekdays,
  startDate,
  target: String(dailyTarget),
  unit: unit ?? "",
  reminder: reminderTime ?? "",
});

const toRequest = ({ target, unit, reminder, ...f }: FormState) => ({
  ...f,
  dailyTarget: Number(target) || 1,
  unit: unit.trim() || null,
  reminderTime: reminder || null,
});

const caption = "text-[13px] font-semibold text-ink-muted";
const errorCls = "text-[13px] font-medium text-danger";
const fieldCls = "min-w-0 rounded-lg border border-outline bg-surface px-3 py-2.5 text-left outline-none focus:border-ink";
const focusRing = "has-focus-visible:outline-2 has-focus-visible:outline-ink";
/** A choice that is filled with ink while it is picked. */
const choice = `relative grid cursor-pointer place-items-center rounded-[10px] border border-outline bg-surface has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-offset-2 ${focusRing}`;

function Section({ title, role, className, children }: { title: string; role: string; className: string; children: ReactNode }) {
  return (
    <div role={role} aria-label={title}>
      <div className={`mb-1.5 ${caption}`}>{title}</div>
      <div className={className}>{children}</div>
    </div>
  );
}

/** A caption over its field. A picker is no `label`: presses in its card would reach the field. */
function Field({ caption: text, as: Tag = "label", children }: { caption: string; as?: "label" | "div"; children: ReactNode }) {
  return (
    <Tag className="flex min-w-0 flex-col gap-1.5">
      <span className={caption}>{text}</span>
      {children}
    </Tag>
  );
}

/** SC-10 Add / Edit Habit (UC-27). */
function HabitForm({ habit, today, onClose }: { habit?: HabitDto; today: string; onClose: () => void }) {
  const t = useTexts();
  const wide = useMediaQuery("(min-width: 880px)");
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  const save = useSaveHabit(habit?.id);
  const [f, setF] = useState(() => (habit ? formFromHabit(habit) : emptyForm(today)));
  const [errors, setErrors] = useState<{ name?: string; form?: string }>({});
  const name = useRef<HTMLInputElement>(null);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setF((s) => ({ ...s, [key]: value }));

  // On phones this would open the keyboard over the form.
  useEffect(() => {
    if (wide && !habit) name.current?.focus();
  }, [wide, habit]);

  function submit() {
    const body = habitSchema.safeParse(toRequest(f));
    // The other fields cannot hold a wrong value.
    if (!body.success) return setErrors({ name: t.messages.MSG02.habit });
    setErrors({});
    save.mutate(body.data, { onSuccess: onClose, onError: () => setErrors({ form: t.messages.MSG04 }) });
  }

  return (
    <FormDialog
      title={habit ? t.habits.edit : t.habits.add}
      place="min-[880px]:mt-10 min-[880px]:mb-8"
      saving={save.isPending}
      onClose={onClose}
      onSave={submit}
    >
      {errors.form && (
        <p role="alert" className={`text-center ${errorCls}`}>
          {errors.form}
        </p>
      )}

      <div className="flex items-center gap-3.5">
        <HabitPicture icon={f.icon} color={f.color} className="size-14" />
        <div className="min-w-0 flex-1">
          <label className="flex flex-col gap-1">
            <span className={caption}>{t.habits.form.name}</span>
            <input
              ref={name}
              autoComplete="off"
              value={f.name}
              maxLength={HABIT_LIMITS.name}
              onChange={(e) => set("name", e.target.value)}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "name-error" : undefined}
              className="min-w-0 border-b border-outline bg-transparent py-1 text-[20px] font-semibold outline-none focus:border-ink aria-invalid:border-danger"
            />
          </label>
          {errors.name && (
            <p id="name-error" role="alert" className={`pt-1 ${errorCls}`}>
              {errors.name}
            </p>
          )}
        </div>
      </div>

      <Section title={t.habits.form.icon} role="radiogroup" className="grid grid-cols-6 gap-2">
        {HABIT_ICONS.map((icon) => (
          <label key={icon} className={`aspect-square ${choice}`}>
            <input
              type="radio"
              name="icon"
              aria-label={t.habits.form.icons[icon]}
              checked={f.icon === icon}
              onChange={() => set("icon", icon)}
              className="sr-only"
            />
            <Icon name={icon} />
          </label>
        ))}
      </Section>

      <ColorPicker value={f.color} onChange={(color) => set("color", color)} />

      <Section title={t.habits.form.weekdays} role="group" className="grid grid-cols-7 gap-1.5">
        {weekdayHeaders(weekStart, t.dates.weekdays).map((label, i) => {
          const day = ((weekStart - 1 + i) % 7) + 1;
          const others = f.weekdays.filter((d) => d !== day);
          return (
            <label key={day} className={`h-10 text-[13px] font-semibold ${choice}`}>
              <input
                type="checkbox"
                checked={others.length < f.weekdays.length}
                // One day always stays picked.
                onChange={(e) => (e.target.checked ? set("weekdays", [...others, day]) : others.length && set("weekdays", others))}
                className="sr-only"
              />
              {label}
            </label>
          );
        })}
      </Section>

      <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">
        <Field caption={t.habits.form.target}>
          <input
            inputMode="numeric"
            autoComplete="off"
            value={f.target}
            {...wholeValue}
            onChange={(e) => set("target", e.target.value.replace(/\D/g, "").slice(0, 3))}
            onBlur={() => set("target", String(Number(f.target) || 1))}
            className={fieldCls}
          />
        </Field>
        <Field caption={t.habits.form.unit}>
          <input
            autoComplete="off"
            value={f.unit}
            maxLength={HABIT_LIMITS.unit}
            onChange={(e) => set("unit", e.target.value)}
            className={fieldCls}
          />
        </Field>
        <Field caption={t.habits.form.reminder} as="div">
          <TimeField label={t.habits.form.reminder} none={t.habits.form.noReminder} value={f.reminder} onChange={(v) => set("reminder", v)} className={fieldCls} />
        </Field>
        <Field caption={t.habits.form.startDate} as="div">
          <DateField
            label={t.habits.form.startDate}
            value={f.startDate}
            today={today}
            weekStart={weekStart}
            onChange={(v) => set("startDate", v)}
            className={fieldCls}
          />
        </Field>
      </div>
      {f.reminder && <DeviceHint alone />}
    </FormDialog>
  );
}

export function NewHabitScreen({ fallback }: { fallback?: string }) {
  const leave = useLeave(fallback);
  const me = useSession().data;
  const settings = useSettings().data;
  if (!me || !settings) return null;
  return <HabitForm today={localDate(new Date(), me.timeZone)} onClose={leave} />;
}

/** Only the owner edits. */
export function EditHabitScreen({ id, fallback }: { id: string; fallback?: string }) {
  const t = useTexts();
  const leave = useLeave(fallback);
  const settings = useSettings().data;
  const { data, error } = useHabit(id);
  if (error || data?.readOnly) {
    return (
      <FormDialog title={t.habits.edit} onClose={leave}>
        <p className="py-6 text-center text-ink-muted">{!error ? t.messages.MSG18 : isGone(error) ? t.habits.gone : t.habits.failed}</p>
      </FormDialog>
    );
  }
  if (!data || !settings) return null;
  return <HabitForm habit={data.habit} today={data.today} onClose={leave} />;
}
