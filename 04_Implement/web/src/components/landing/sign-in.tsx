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
    <div className={`flex flex-col gap-3.5 ${className}`}>
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className={`flex h-[54px] w-full items-center justify-center gap-3 rounded-[14px] pr-6 pl-5 text-[15px] font-semibold whitespace-nowrap transition-transform duration-[120ms] ease-(--ease) active:scale-[0.98] disabled:opacity-60 min-[880px]:w-[300px] ${
          night ? "bg-ink text-paper" : "border border-outline bg-surface"
        }`}
      >
        <span aria-hidden="true" className={`grid size-[26px] flex-none place-items-center rounded-full text-sm leading-none font-extrabold ${night ? "bg-paper text-ink" : "bg-ink text-paper"}`}>
          G
        </span>
        {t.landing.signIn}
      </button>
      {error ? (
        <div className={night ? "day" : ""}>
          <p
            role="alert"
            ref={bringIntoView}
            className={`flex scroll-mb-5 items-center gap-2.5 text-left leading-[1.4] text-danger ${
              night
                ? "rounded-[10px] bg-paper px-4 py-3 text-[15px] font-semibold"
                : "rounded-lg bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3.5 py-[11px] text-[14px] font-medium"
            }`}
          >
            <Icon name="close" size={night ? 18 : 17} strokeWidth={2} />
            {t.messages.MSG01}
          </p>
        </div>
      ) : (
        note && <p className="text-balance">{t.landing.firstTime}</p>
      )}
    </div>
  );
}
