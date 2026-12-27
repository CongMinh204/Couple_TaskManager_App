import type { Metadata } from "next";
import { headers } from "next/headers";
import { LandingPage } from "@/components/landing/landing-page";
import { APP_NAME } from "@/constants/app";
import { InLanguage } from "@/i18n/in-language";
import { textsOf } from "@/i18n/texts";
import { visitorOf } from "@/lib/visitor";
import { languageOfRequest } from "@/server/http/language";

/** What a chat shows under a link to the app: the words that computers see first, in the page itself. */
export async function generateMetadata(): Promise<Metadata> {
  const { hero } = (await textsOf(await languageOfRequest())).landing;
  const description = `${hero.letter} ${hero.enjoy} 🧡`;
  return { description, openGraph: { type: "website", siteName: APP_NAME, title: `${APP_NAME} · ${hero.title.join(" ")}`, description } };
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
