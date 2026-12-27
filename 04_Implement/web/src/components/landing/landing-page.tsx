"use client";

import { useEffect, useSyncExternalStore } from "react";
import { TopEdge } from "@/components/ui/top-edge";
import { APP_NAME } from "@/constants/app";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useTexts } from "@/i18n/use-texts";
import { forgetKept } from "@/lib/kept-answers";
import { isTablet, type Visitor } from "@/lib/visitor";
import { Hero, Opened, PhoneTop } from "./first-screen";
import { Guide } from "./guide";
import { LanguageButton } from "./language-button";
import { Both, End, Focus, TwoDays } from "./sections";
import { SignIn } from "./sign-in";

const never = () => () => {};

/**
 * SC-01 for people who are not signed in: what the app is, and the way in. Phones are told how to put it on their home
 * screen first; from there it opens with the button alone. `failed`: the last sign-in did not work.
 */
export function LandingPage({ failed, visitor }: { failed: boolean; visitor: Visitor }) {
  const t = useTexts();
  const isIpad = useSyncExternalStore(never, () => isTablet(navigator), () => false);
  // An app on the home screen of an iPhone looks like a page inside another app.
  const isApp = useMediaQuery("(display-mode: standalone)");
  // Nobody is signed in, also after signing out on another device.
  useEffect(() => void forgetKept(), []);
  const guide = { phone: visitor.phone ?? (isIpad ? "iphone" : null), inside: visitor.inside && !isApp } as const;
  const small = "text-center text-[14px] leading-[1.45]";
  return (
    <>
      <title>{`${APP_NAME} · ${t.landing.hero.title.join(" ")}`}</title>
      <TopEdge night />
      <main className="@container flex-1 overflow-x-clip">
        <div className="hidden standalone:max-[880px]:block">
          <Opened>
            <div className="flex flex-col gap-4">
              <SignIn night note failed={failed} className={small} />
              <LanguageButton side="left" className="self-center" />
            </div>
          </Opened>
        </div>
        <div className="[--side:20px] min-[880px]:[--side:clamp(24px,4cqw,64px)] standalone:max-[880px]:hidden">
          <Hero>
            {guide.inside ? (
              <div className="day max-w-[400px]">
                <Guide {...guide} />
              </div>
            ) : (
              <SignIn night note failed={failed} className="max-w-[400px]" />
            )}
          </Hero>
          <div className="relative min-[880px]:hidden">
            <PhoneTop />
            <LanguageButton side="left" className="absolute top-3 left-2.5 z-10" />
            <div className="relative mx-auto flex max-w-[430px] flex-col gap-3.5 px-(--side) pt-1.5">
              <Guide {...guide} />
              {!guide.inside && <SignIn note failed={failed} className={small} />}
            </div>
          </div>
          <TwoDays />
          <Focus />
          <Both />
          <End>{!guide.inside && <SignIn night className="max-[880px]:mt-[18px] min-[880px]:items-center" />}</End>
        </div>
      </main>
    </>
  );
}
