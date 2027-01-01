import type { ReactNode } from "react";
import type { Texts } from "@/i18n/vi";
import { Icon, type IconName } from "./icons";

/** A button of the phone or its browser, drawn as it looks there. */
export function Key({ icon, word }: { icon?: IconName; word?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-9 flex-none place-items-center rounded-lg border border-outline bg-paper text-base font-medium ${word ? "px-3" : "w-9"}`}
    >
      {word ?? <Icon name={icon!} />}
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
    <ol className="flex flex-col gap-3">
      {steps.map(({ words, or, keys }, i) => (
        <li key={i} className="flex min-h-10 items-center gap-3">
          <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-full bg-ink text-sm leading-none font-medium text-paper">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            {words}
            {or && <span className="block text-sm text-ink-muted">{or}</span>}
          </span>
          <span className="flex flex-none gap-1">{keys}</span>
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
    { words: share(dots), or: shareOr, keys: <><Key icon="dots" /><Key icon="share" /></> },
    { words: add, keys: <Key icon="addToHome" /> },
    // An iPhone keeps what is signed in there apart from Safari.
    { words: confirm, keys: <Key word={confirmKey} /> },
  ];
}
