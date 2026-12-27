"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

// Only the official site is counted: not a computer, not a preview.
const ID = process.env.NEXT_PUBLIC_DEPLOYMENT === "production" ? process.env.NEXT_PUBLIC_GA_ID : undefined;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

// gtag.js reads the `arguments` object itself, not an array.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

let started = false;
let counted: string | undefined;

/**
 * Google Analytics: which screens are opened, and nothing about what is on them. The address is sent without the ids of
 * tasks and habits, without what was searched for, and without what follows "?" or "#".
 */
export function Analytics() {
  const path = usePathname();

  useEffect(() => {
    if (!ID) return;
    const screen = path.replace(/\/[0-9a-f-]{36}/g, "/:id");
    const page = { page_location: location.origin + screen, page_title: screen };
    // Google's tag counts the page it is loaded on by itself, whatever `send_page_view` says. So the address is set
    // before anything else, and that first screen is not counted a second time.
    if (!started) {
      started = true;
      gtag("set", { ...page, page_referrer: document.referrer && new URL(document.referrer).origin });
      gtag("js", new Date());
      gtag("config", ID, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      counted = screen;
    } else if (counted !== screen) {
      counted = screen;
      gtag("set", page);
      gtag("event", "page_view");
    }
  }, [path]);

  return ID ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} /> : null;
}
