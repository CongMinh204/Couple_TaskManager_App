/**
 * The pages of the app, which the service worker (app/sw.ts) keeps for when there is no connection (UC-38; README, O3).
 * They have nothing of anyone in them: what they show they ask for.
 */
export const KEPT_PAGES = "kept-pages-";
/** What the app tells the service worker when someone is signed in: from then on the server gives it these pages. */
export const KEEP_PAGES = "KEEP_PAGES";

/** In a kept page it stands for the id of any task or habit. */
export const ANY_ID = "0a0b0c0d-0000-4000-8000-0d0c0b0a0000";

export const PAGES = [
  "/tasks",
  "/calendar",
  "/timer",
  "/habits",
  "/stats",
  "/timer/history",
  "/tasks/search",
  `/tasks/${ANY_ID}`,
  `/habits/${ANY_ID}`,
];

/** Has no page of the app, only a server. */
const SERVER = /^\/(login|auth|api|serwist)(\/|$)/;
const DETAILS = /^\/(tasks|habits)\/([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i;

/** The kept page for an address, with the id it is about; `/tasks` in place of one that is not kept. Undefined: not a page of the app. */
export function keptPageOf(pathname: string): { page: string; id?: string } | undefined {
  if (SERVER.test(pathname)) return undefined;
  const [, kind, id] = DETAILS.exec(pathname) ?? [];
  if (id) return { page: `/${kind}/${ANY_ID}`, id };
  return { page: PAGES.includes(pathname) ? pathname : "/tasks" };
}
