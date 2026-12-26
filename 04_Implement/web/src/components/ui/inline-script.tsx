"use client";

/** Runs while the browser reads the page from the server. React warns of scripts that it makes itself: these do not run. */
export const InlineScript = ({ code }: { code: string }) => (
  <script
    type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
    suppressHydrationWarning
    dangerouslySetInnerHTML={{ __html: code }}
  />
);
