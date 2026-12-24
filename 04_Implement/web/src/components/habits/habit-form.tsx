"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DateField } from "@/components/ui/date-field";
import { FormDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { TimeField } from "@/components/ui/time-field";
import { message } from "@/constants/messages";
import { useSession, useSettings } from "@/hooks/use-account";
import { useHabit, useSaveHabit } from "@/hooks/use-habits";
import { useLeave } from "@/hooks/use-leave";
import { useMediaQuery } from "@/hooks/use-media-query";
import { weekdayHeaders } from "@/lib/calendar";
import { localDate } from "@/lib/task-groups";
import type { HabitDto } from "@/server/dtos/habit";
import { HABIT_COLORS, HABIT_ICONS, HABIT_LIMITS, habitSchema, type HabitColor, type HabitIcon } from "@/shared/habit-schema";
import { HABIT_FILL } from "./habit-colors";
import { HabitPicture } from "./habit-ring";

const ICON_LABELS: Record<HabitIcon, string> = {
  droplet: "Giọt nước",
  book: "Sách",
  moon: "Mặt trăng",
  sparkle: "Lấp lánh",
  flame: "Ngọn lửa",
  cup: "Cốc cà phê",
  sun: "Mặt trời",
  timer: "Đồng hồ",
  history: "Ghi chú",
  habits: "Mầm cây",
  check: "Dấu tích",
  calendar: "Lịch",
};
const COLOR_LABELS: Record<HabitColor, string> = {
  "accent-2": "Màu 1",
  accent: "Màu 2",
  ink: "Màu 3",
  muted: "Trung tính",
};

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
    if (!body.success) return setErrors({ name: message("MSG02", { field: "tên thói quen" }) });
    setErrors({});
    save.mutate(body.data, { onSuccess: onClose, onError: () => setErrors({ form: message("MSG04") }) });
  }

  return (
    <FormDialog
      title={habit ? "Sửa thói quen" : "Thêm thói quen"}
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
            <span className={caption}>Tên thói quen *</span>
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

      <Section title="Biểu tượng" role="radiogroup" className="grid grid-cols-6 gap-2">
        {HABIT_ICONS.map((icon) => (
          <label key={icon} className={`aspect-square ${choice}`}>
            <input
              type="radio"
              name="icon"
              aria-label={ICON_LABELS[icon]}
              checked={f.icon === icon}
              onChange={() => set("icon", icon)}
              className="sr-only"
            />
            <Icon name={icon} />
          </label>
        ))}
      </Section>

      <Section title="Màu" role="radiogroup" className="flex gap-2.5">
        {HABIT_COLORS.map((color) => (
          <label
            key={color}
            className={`relative size-9 cursor-pointer rounded-full border-[3px] border-paper shadow-[0_0_0_1px_var(--outline)] has-checked:shadow-[0_0_0_2px_var(--ink)] has-focus-visible:outline-offset-4 ${HABIT_FILL[color]} ${focusRing}`}
          >
            <input
              type="radio"
              name="color"
              aria-label={COLOR_LABELS[color]}
              checked={f.color === color}
              onChange={() => set("color", color)}
              className="sr-only"
            />
          </label>
        ))}
      </Section>

      <Section title="Lặp theo thứ" role="group" className="grid grid-cols-7 gap-1.5">
        {weekdayHeaders(weekStart).map((label, i) => {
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
        <Field caption="Mục tiêu mỗi ngày">
          <input
            inputMode="numeric"
            autoComplete="off"
            value={f.target}
            onChange={(e) => set("target", e.target.value.replace(/\D/g, "").slice(0, 3))}
            onBlur={() => set("target", String(Number(f.target) || 1))}
            className={fieldCls}
          />
        </Field>
        <Field caption="Đơn vị">
          <input
            autoComplete="off"
            value={f.unit}
            maxLength={HABIT_LIMITS.unit}
            onChange={(e) => set("unit", e.target.value)}
            className={fieldCls}
          />
        </Field>
        <Field caption="Giờ nhắc" as="div">
          <TimeField label="Giờ nhắc" none="Không nhắc" value={f.reminder} onChange={(v) => set("reminder", v)} className={fieldCls} />
        </Field>
        <Field caption="Ngày bắt đầu" as="div">
          <DateField
            label="Ngày bắt đầu"
            value={f.startDate}
            today={today}
            weekStart={weekStart}
            onChange={(v) => set("startDate", v)}
            className={fieldCls}
          />
        </Field>
      </div>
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
  const leave = useLeave(fallback);
  const settings = useSettings().data;
  const { data, isError } = useHabit(id);
  if (isError || data?.readOnly) {
    return (
      <FormDialog title="Sửa thói quen" onClose={leave}>
        <p className="py-6 text-center text-ink-muted">{isError ? "Thói quen này không còn nữa." : message("MSG18")}</p>
      </FormDialog>
    );
  }
  if (!data || !settings) return null;
  return <HabitForm habit={data.habit} today={data.today} onClose={leave} />;
}
