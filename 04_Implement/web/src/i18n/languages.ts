/** The languages of the app, each by its own name. `tag`: for the browser and for those who hear the page. */
export const LANGUAGES = {
  vi: { name: "Tiếng Việt", tag: "vi" },
  en: { name: "English", tag: "en-GB" },
  de: { name: "Deutsch", tag: "de" },
} as const;

export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_KEYS = Object.keys(LANGUAGES) as [Language, ...Language[]];
export const isLanguage = (it: unknown): it is Language => LANGUAGE_KEYS.includes(it as Language);

/**
 * The language that a device wants most (`Accept-Language`) and that the app has: English if it has none of them. What
 * asks without naming any is no person but, for example, Zalo that shows a link: the app is from Việt Nam.
 */
export function languageOfDevice(accepted: string | null): Language {
  if (!accepted) return "vi";
  const wanted = accepted
    .split(",")
    .map((part) => {
      const [tag, rank = "1"] = part.trim().split(/\s*;\s*q=/);
      return { language: tag.split("-")[0].toLowerCase(), rank: Number(rank) };
    })
    .filter(({ rank }) => rank > 0)
    .sort((a, b) => b.rank - a.rank);
  return wanted.map(({ language }) => language).find(isLanguage) ?? "en";
}
