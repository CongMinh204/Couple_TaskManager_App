/** What someone holds who opens the introduction. A computer has no `phone`. */
export interface Visitor {
  phone: "iphone" | "android" | null;
  /** Inside another app, such as Zalo or Messenger: Google lets nobody sign in there. */
  inside: boolean;
}

/** Facebook with Messenger, Instagram, Zalo, Line, TikTok, WeChat, QQ; `; wv)` is said by any app on Android. */
const APPS = /FBAN|FBAV|FB_IAB|Instagram|Zalo|\bLine\/|musical_ly|Bytedance|TikTok|MicroMessenger|\bQQ\/|; wv\)/i;

/**
 * Read from the `user-agent`, so that the guide is right from the first picture on. An iPad says it is a Mac: the page
 * finds that out itself (`isTablet`).
 */
export function visitorOf(userAgent: string): Visitor {
  const phone = /iPhone|iPod|iPad/.test(userAgent) ? "iphone" : /Android/.test(userAgent) ? "android" : null;
  // Every browser of an iPhone names Safari. An app that shows a page does not.
  const nameless = phone === "iphone" && !/Safari\//.test(userAgent);
  return { phone, inside: phone !== null && (nameless || APPS.test(userAgent)) };
}

/** An iPad that says it is a Mac: no Mac has a screen to touch. */
export const isTablet = ({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">) =>
  /Macintosh/.test(userAgent) && maxTouchPoints > 1;
