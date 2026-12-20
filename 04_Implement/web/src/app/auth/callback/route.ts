import { NextResponse, type NextRequest } from "next/server";
import { supabaseForRequest } from "@/server/persistence/supabase-server";
import { AuthService } from "@/server/services/auth-service";
import { ProfileService } from "@/server/services/profile-service";

/**
 * GET /auth/callback (SDD 4.1.1 AuthController). Exchanges the code for a
 * session and, on the first sign-in, creates the profile with the browser's
 * time zone sent through the OAuth redirect (UC-01, BR-02). Errors go back to
 * the login screen, which shows MSG01.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const timeZone = url.searchParams.get("tz");
  const failed = new URL("/login?error=1", url.origin);

  if (!code || url.searchParams.get("error")) return NextResponse.redirect(failed);

  try {
    const db = await supabaseForRequest();
    const user = await new AuthService(db).exchangeCode(code);
    await new ProfileService(db).bootstrapProfile(user, timeZone);
    return NextResponse.redirect(new URL("/", url.origin));
  } catch (error) {
    console.error("sign-in failed", error);
    return NextResponse.redirect(failed);
  }
}
