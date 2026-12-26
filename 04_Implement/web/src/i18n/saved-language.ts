import { LANGUAGES, type Language } from "./languages";

/** The language that this device had last. A cookie, because the server writes the introduction in it. */
export const LANGUAGE_COOKIE = "cuppo-language";
/** A year. */
export const LANGUAGE_COOKIE_AGE = 365 * 24 * 60 * 60;

export function rememberLanguage(language: Language) {
  document.cookie = `${LANGUAGE_COOKIE}=${language}; path=/; max-age=${LANGUAGE_COOKIE_AGE}; samesite=lax`;
}

const OTHERS = Object.fromEntries(Object.entries(LANGUAGES).flatMap(([key, { tag }]) => (key === "vi" ? [] : [[key, tag]])));

/**
 * Inline script run before the first paint (see layout.tsx). The screens come from the server in Vietnamese. In another
 * language no words are seen until its own are there (`InLanguage`), or until that takes too long.
 */
export const LANGUAGE_BOOT_SCRIPT = `try{var l=${JSON.stringify(OTHERS)}[(/(?:^|; )${LANGUAGE_COOKIE}=(\\w+)/.exec(document.cookie)||[])[1]];if(l&&location.pathname!="/login"){var h=document.documentElement;h.lang=l;h.dataset.words="coming";setTimeout(function(){delete h.dataset.words},4000)}}catch(e){}`;
