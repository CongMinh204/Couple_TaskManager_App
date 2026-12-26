"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { InLanguage } from "@/i18n/in-language";
import { reportProblem } from "@/lib/report-problem";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        // The screens say that something went wrong; what it was would be lost without this.
        queryCache: new QueryCache({ onError: (error) => reportProblem(error) }),
        mutationCache: new MutationCache({ onError: (error) => reportProblem(error) }),
        // What was seen stays for half an hour: a screen that is opened again is there at once, and is read anew.
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, gcTime: 30 * 60_000 } },
      }),
  );
  return (
    <InLanguage>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </InLanguage>
  );
}
