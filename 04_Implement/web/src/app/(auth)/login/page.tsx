import type { Metadata } from "next";
import { headers } from "next/headers";
import { LandingPage } from "@/components/landing/landing-page";
import { InLanguage } from "@/i18n/in-language";
import { textsOf } from "@/i18n/texts";
import { visitorOf } from "@/lib/visitor";
import { languageOfRequest } from "@/server/http/language";

export async function generateMetadata(): Promise<Metadata> {
  return { description: (await textsOf(await languageOfRequest())).app.about };
}

/** SC-01 Login (UC-01). */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ error }, head, language] = await Promise.all([searchParams, headers(), languageOfRequest()]);
  return (
    <InLanguage language={language}>
      <LandingPage failed={error !== undefined} visitor={visitorOf(head.get("user-agent") ?? "")} />
    </InLanguage>
  );
}
