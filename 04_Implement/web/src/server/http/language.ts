import "server-only";
import { cookies, headers } from "next/headers";
import { isLanguage, languageOfDevice, type Language } from "@/i18n/languages";
import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_AGE } from "@/i18n/saved-language";

/** The language of whoever asks: the one that the device had last, else the one of the device itself. */
export async function languageOfRequest(): Promise<Language> {
  const [saved, head] = await Promise.all([cookies(), headers()]);
  const last = saved.get(LANGUAGE_COOKIE)?.value;
  return isLanguage(last) ? last : languageOfDevice(head.get("accept-language"));
}

/** The device has it from its next page on. */
export async function sendLanguage(language: Language): Promise<void> {
  (await cookies()).set(LANGUAGE_COOKIE, language, { path: "/", maxAge: LANGUAGE_COOKIE_AGE, sameSite: "lax" });
}
