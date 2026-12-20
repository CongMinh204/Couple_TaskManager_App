"use client";

import { useState } from "react";
import { message } from "@/constants/messages";
import { supabaseBrowser } from "@/lib/supabase/browser";

export function LoginForm({ initialError }: { initialError: boolean }) {
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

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
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className="flex h-[54px] items-center justify-center gap-3 rounded-[14px] border border-[color-mix(in_srgb,var(--ink)_24%,transparent)] bg-surface font-semibold transition-transform duration-[120ms] ease-[var(--ease)] active:scale-[0.98] disabled:opacity-60"
      >
        <span className="grid size-[26px] place-items-center rounded-full bg-ink text-sm font-extrabold text-on-ink">G</span>
        Đăng nhập bằng Google
      </button>
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3.5 py-3 text-[13px] font-medium text-danger"
        >
          {message("MSG01")}
        </div>
      )}
    </div>
  );
}
