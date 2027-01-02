import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PLACE_HEADER } from "@/server/http/problem";
import { SESSION_COOKIE } from "@/server/persistence/session-cookie";

/** Pages reachable without a session. API routes answer 401 themselves. */
const PUBLIC_PATHS = ["/login", "/auth/", "/api/"];

/**
 * Refreshes the Supabase session cookie on every page request and sends
 * signed-out users to the login screen (SDD 1.2.2, middleware).
 */
export async function proxy(request: NextRequest) {
  request.headers.set(PLACE_HEADER, `${request.method} ${request.nextUrl.pathname}`);
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // getClaims validates the JWT; it also refreshes an expired session via setAll.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p));

  if (!signedIn && !isPublic) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    return NextResponse.redirect(login);
  }
  if (signedIn && path === "/login") {
    const home = request.nextUrl.clone();
    home.pathname = "/";
    home.search = "";
    return NextResponse.redirect(home);
  }
  return response;
}

export const config = {
  // Skip static files, the service worker and the manifest. Also what an open app asks every few seconds (README, J9):
  // Vercel counts a request that comes through here as two, and the route refreshes the session by itself.
  matcher: [
    "/((?!_next/static|_next/image|serwist/|icons/|music/|favicon.ico|manifest.webmanifest|api/timer/together$).*)",
  ],
};
