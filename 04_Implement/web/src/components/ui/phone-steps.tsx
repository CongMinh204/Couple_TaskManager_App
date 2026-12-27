import type { ReactNode } from "react";
import type { Texts } from "@/i18n/vi";
import { Icon, type IconName } from "./icons";

/** A button of the phone or its browser, drawn as it looks there. */
export function Key({ icon, size = 21, word }: { icon?: IconName; size?: number; word?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-[38px] flex-none place-items-center rounded-[11px] border border-outline bg-paper text-[14px] font-semibold ${word ? "px-3" : "w-[38px]"}`}
    >
      {word ?? <Icon name={icon!} size={size} />}
    </span>
  );
}

export interface Step {
  words: ReactNode;
  /** The same on other phones. */
  or?: string;
  keys: ReactNode;
}

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex flex-col gap-[11px]">
      {steps.map(({ words, or, keys }, i) => (
        <li key={i} className="flex min-h-10 items-center gap-2.5">
          <span aria-hidden="true" className="grid size-[26px] flex-none place-items-center rounded-full bg-ink text-[13px] leading-none font-bold text-paper">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1 leading-[1.4]">
            {words}
            {or && <span className="mt-px block text-[13px] text-ink-muted">{or}</span>}
          </span>
          <span className="flex flex-none gap-1.5">{keys}</span>
        </li>
      ))}
    </ol>
  );
}

/** How the app gets on the home screen of an iPhone. */
export function iphoneSteps({ landing: { guide } }: Texts): Step[] {
  const dots = <b role="img" aria-label={guide.dots}>⋯</b>;
  const { share, shareOr, add, confirm, confirmKey } = guide.iphone;
  return [
    { words: share(dots), or: shareOr, keys: <><Key icon="dots" size={20} /><Key icon="share" size={20} /></> },
    { words: add, keys: <Key icon="addToHome" /> },
    // An iPhone keeps what is signed in there apart from Safari.
    { words: confirm, keys: <Key word={confirmKey} /> },
  ];
}
