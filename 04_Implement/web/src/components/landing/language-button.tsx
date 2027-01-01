"use client";

import { Icon } from "@/components/ui/icons";
import { LanguageField } from "@/components/ui/language-field";
import { applyLanguage } from "@/i18n/in-language";
import { LANGUAGES } from "@/i18n/languages";
import { useTexts } from "@/i18n/use-texts";

/** The language of the introduction, on the night. `side`: where the edges of the button and of its list are in line. */
export function LanguageButton({ side, className }: { side: "left" | "right"; className: string }) {
  const t = useTexts();
  return (
    <div className={`night ${className}`}>
      <LanguageField
        value={t.language}
        onChange={applyLanguage}
        side={side}
        className="flex h-9 items-center gap-2 rounded-lg px-3 text-base font-medium whitespace-nowrap transition-colors duration-150 hover:bg-hairline aria-expanded:bg-hairline"
        after={<Icon name="down" size={16} className="-ml-1" />}
      >
        <Icon name="globe" />
        <span className="max-[350px]:hidden">{LANGUAGES[t.language].name}</span>
      </LanguageField>
    </div>
  );
}
