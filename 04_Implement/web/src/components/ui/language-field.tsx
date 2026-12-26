"use client";

import type { ComponentProps } from "react";
import { LANGUAGE_KEYS, LANGUAGES, type Language } from "@/i18n/languages";
import { useTexts } from "@/i18n/use-texts";
import { SelectField } from "./select-field";

/** Every language by its own name: whoever looks for theirs may not read the one that shows. */
const OPTIONS = LANGUAGE_KEYS.map((value) => ({ value, label: LANGUAGES[value].name, lang: LANGUAGES[value].tag }));

/** The list of languages, the same in Settings, in the account menu and on the introduction. */
export function LanguageField({
  onChange,
  ...look
}: { value: Language; onChange: (language: Language) => void } & Omit<ComponentProps<typeof SelectField>, "label" | "value" | "options" | "onChange" | "minWidth">) {
  const t = useTexts();
  return <SelectField label={t.settings.language} options={OPTIONS} onChange={(v) => onChange(v as Language)} minWidth={136} {...look} />;
}
