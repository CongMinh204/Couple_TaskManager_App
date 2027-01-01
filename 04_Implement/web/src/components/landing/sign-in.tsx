"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import { isStill } from "@/lib/motion";
import { supabaseBrowser } from "@/lib/supabase/browser";

/** On phones the button is at the lower edge of the screen, and what went wrong is under it. */
const bringIntoView = (message: HTMLElement | null) => message?.scrollIntoView({ block: "nearest", behavior: isStill() ? "auto" : "smooth" });

/**
 * Signs in with Google (UC-01). Under the button is what went wrong, else, with `note`, what happens the first time.
 * `night`: it lies on the sky.
 */
export function SignIn({
  night = false,
  note = false,
  failed = false,
  className = "",
}: {
  night?: boolean;
  note?: boolean;
  /** The last try, before this page was loaded, did not work. */
  failed?: boolean;
  className?: string;
}) {
  const t = useTexts();
  const [error, setError] = useState(failed);
  const [pending, setPending] = useState(false);

  // On the way back from Google the browser may show the page as it was left.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => e.persisted && setPending(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  async function signIn() {
    setPending(true);
    setError(false);
    // The browser's time zone travels through the OAuth redirect so the
    // profile can be created with it on the first sign-in (BR-02).
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("tz", Intl.DateTimeFormat().resolvedOptions().timeZone);
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString(), queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setError(true);
      setPending(false);
    }
  }

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className={`flex h-12 w-full items-center justify-center gap-3 rounded-lg px-5 text-base font-medium whitespace-nowrap transition-transform duration-150 ease-(--ease) active:scale-[0.98] disabled:opacity-60 min-[880px]:w-75 ${
          night ? "bg-ink text-paper" : "border border-outline bg-surface"
        }`}
      >
        <span aria-hidden="true" className={`grid size-7 flex-none place-items-center rounded-full text-base leading-none font-medium ${night ? "bg-paper text-ink" : "bg-ink text-paper"}`}>
          G
        </span>
        {t.landing.signIn}
      </button>
      {error ? (
        <div className={night ? "day" : ""}>
          <p
            role="alert"
            ref={bringIntoView}
            className={`flex scroll-mb-5 items-center gap-3 rounded-lg px-4 py-3 text-left text-base font-medium text-danger ${night ? "bg-paper" : "bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]"}`}
          >
            <Icon name="close" />
            {t.messages.MSG01}
          </p>
        </div>
      ) : (
        note && <p className="text-balance">{t.landing.firstTime}</p>
      )}
    </div>
  );
}
