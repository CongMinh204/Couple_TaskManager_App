import type { CookieOptions } from "@supabase/ssr";

/**
 * The session is for the server alone (SDD 5.3): no script of a page can read its cookies, and outside localhost they
 * only travel encrypted. Those with which a sign-in starts are written by the browser; the server only deletes them.
 */
export const SESSION_COOKIE: CookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production" };
