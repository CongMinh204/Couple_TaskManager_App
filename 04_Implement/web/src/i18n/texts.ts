import type { Language } from "./languages";
import { vi, type Texts } from "./vi";

/** Vietnamese is in the app itself; the others are fetched by those who use them. */
const FETCH: Record<Language, () => Promise<Texts>> = {
  vi: async () => vi,
  en: async () => (await import("./en")).en,
  de: async () => (await import("./de")).de,
};

const asked = new Map<Language, Promise<Texts>>();

/** Every text of the app in a language. The same promise each time, for `use`. */
export function textsOf(language: Language): Promise<Texts> {
  let texts = asked.get(language);
  if (!texts) {
    texts = FETCH[language]();
    asked.set(language, texts);
    // The next try may work.
    texts.catch(() => asked.delete(language));
  }
  return texts;
}
