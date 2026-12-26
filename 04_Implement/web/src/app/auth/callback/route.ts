import { NextResponse, type NextRequest } from "next/server";
import { languageOfRequest, sendLanguage } from "@/server/http/language";
import { reportProblem } from "@/server/http/report-problem";
import { supabaseForRequest } from "@/server/persistence/supabase-server";
import { AuthService } from "@/server/services/auth-service";
import { ProfileService } from "@/server/services/profile-service";
import { AppError } from "@/shared/errors/app-errors";

/**
 * GET /auth/callback (SDD 4.1.1 AuthController). Exchanges the code for a
 * session and, on the first sign-in, creates the profile with the browser's
 * time zone sent through the OAuth redirect (UC-01, BR-02) and the language of
 * the login screen. Errors go back to that screen, which shows MSG01.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const timeZone = url.searchParams.get("tz");
  const failed = new URL("/login?error=1", url.origin);

  const refusal = url.searchParams.get("error");
  if (!code || refusal) {
    // "access_denied" is a person who pressed "Cancel" at Google. With anything else, nobody can sign in.
    if (refusal && refusal !== "access_denied") {
      await reportProblem(new AppError(401, url.searchParams.get("error_code") ?? refusal, "sign-in refused"));
    }
    return NextResponse.redirect(failed);
  }

  try {
    const db = await supabaseForRequest();
    const user = await new AuthService(db).exchangeCode(code);
    // The app is in the language of the account from its first page on.
    await sendLanguage(await new ProfileService(db).bootstrapProfile(user, timeZone, await languageOfRequest()));
    return NextResponse.redirect(new URL("/", url.origin));
  } catch (error) {
    console.error("sign-in failed", error);
    await reportProblem(error);
    return NextResponse.redirect(failed);
  }
}
