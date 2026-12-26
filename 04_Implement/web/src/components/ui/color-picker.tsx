"use client";

import { useId } from "react";
import { labelColor } from "@/components/tasks/task-format";
import { colorNames } from "@/constants/colors";
import { DEFAULT_PALETTE } from "@/constants/palettes";
import { useSettings } from "@/hooks/use-account";
import { useTexts } from "@/i18n/use-texts";
import { LABEL_COLORS, type LabelColor } from "@/shared/label-schema";

/** "Màu" of a label or a habit (boards "Sửa nhãn"): ten swatches in two rows, the name of the picked one at the top. */
export function ColorPicker({ value, onChange }: { value: LabelColor; onChange: (color: LabelColor) => void }) {
  const t = useTexts();
  const names = colorNames(t, useSettings().data?.settings.palette ?? DEFAULT_PALETTE);
  const name = useId();
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between text-[13px] font-semibold">
        <span className="text-ink-muted">{t.fields.color}</span>
        <span>{names[value]}</span>
      </div>
      <div role="radiogroup" aria-label={t.fields.color} className="grid grid-cols-5 gap-y-3.5">
        {LABEL_COLORS.map((color) => (
          <label key={color} className="relative grid cursor-pointer place-items-center">
            <input
              type="radio"
              name={name}
              aria-label={names[color]}
              checked={value === color}
              onChange={() => onChange(color)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              style={{ background: labelColor(color) }}
              className="size-9 rounded-full transition-[scale,box-shadow] duration-200 ease-[var(--spring)] peer-active:scale-[0.84] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_14%,transparent)] peer-checked:shadow-[0_0_0_2px_var(--paper),0_0_0_4px_var(--ink)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[6px] peer-focus-visible:outline-ink"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
