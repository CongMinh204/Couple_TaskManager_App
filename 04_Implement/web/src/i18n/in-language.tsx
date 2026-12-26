"use client";

import { startTransition, use, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { InlineScript } from "@/components/ui/inline-script";
import { isStill } from "@/lib/motion";
import { LANGUAGE_KEYS, LANGUAGES, type Language } from "./languages";
import { rememberLanguage } from "./saved-language";
import { textsOf } from "./texts";
import { TextsContext } from "./use-texts";
import { vi, type Texts } from "./vi";

/** What <html> says: the language of the page, also while its words are on their way. */
const languageOfPage = () => LANGUAGE_KEYS.find((key) => LANGUAGES[key].tag === document.documentElement.lang) ?? "vi";

/** Those who show the texts: `InLanguage`, in one place or two. */
const places = new Set<(texts: Texts) => void>();
let shown: Texts | undefined;
/** The last one that was asked for. */
let wanted: Language | undefined;

/** `again`: how long after a failure to ask once more (ms), then twice as long, and so on. */
async function show(language: Language, how: (change: () => void) => void, again = 3000) {
  wanted = language;
  const texts = await textsOf(language).catch(() => undefined);
  if (wanted !== language) return;
  if (texts) {
    shown = texts;
    how(() => places.forEach((put) => put(texts)));
    return;
  }
  // No network: the page works with the words it has until the others come.
  document.documentElement.lang = LANGUAGES[(shown ?? vi).language].tag;
  delete document.documentElement.dataset.words;
  setTimeout(() => wanted === language && void show(language, passOver, 2 * again), again);
}

/** The old words pass into the new ones, like the colours of a palette. */
function passOver(change: () => void) {
  if (isStill() || !document.startViewTransition) return change();
  // Not ready: the page is not seen at the moment.
  document.startViewTransition(() => flushSync(change)).ready.catch(() => {});
}

/** The language that was chosen, here or on another device. This device keeps it. */
export function applyLanguage(language: Language) {
  rememberLanguage(language);
  if (language !== (wanted ?? languageOfPage())) void show(language, passOver);
}

// As early as can be: hidden words wait for it.
if (typeof document !== "undefined" && languageOfPage() !== "vi") textsOf(languageOfPage()).catch(() => {});

/**
 * Gives the texts to all that is inside. The server writes the screens in Vietnamese, whoever asks, and here they get
 * the language of this device. `language`: the one in which the server wrote what is inside.
 */
export function InLanguage({ language, children }: { language?: Language; children: ReactNode }) {
  const written = !language || language === "vi" ? vi : use(textsOf(language));
  const [chosen, setChosen] = useState<Texts>();

  useEffect(() => {
    places.add(setChosen);
    if (language) shown ??= written;
    if (shown) startTransition(() => setChosen(shown));
    else if (!wanted && languageOfPage() !== "vi") void show(languageOfPage(), startTransition);
    return () => void places.delete(setChosen);
  }, [language, written]);

  const sure = chosen ?? (language && written);
  useLayoutEffect(() => {
    if (!sure) return;
    document.documentElement.lang = LANGUAGES[sure.language].tag;
    delete document.documentElement.dataset.words;
  }, [sure]);

  return (
    <TextsContext value={chosen ?? written}>
      {language && <InlineScript code={`document.documentElement.lang=${JSON.stringify(LANGUAGES[language].tag)}`} />}
      {children}
    </TextsContext>
  );
}
