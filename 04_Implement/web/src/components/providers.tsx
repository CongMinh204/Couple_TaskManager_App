"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { InLanguage } from "@/i18n/in-language";
import { followConnection, isOffline } from "@/lib/connection";
import { followPresses } from "@/lib/focus-frame";
import { keepAnswers, orKept } from "@/lib/kept-answers";
import { reportProblem } from "@/lib/report-problem";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        // The screens say that something went wrong; what it was would be lost without this.
        queryCache: new QueryCache({ onError: (error) => reportProblem(error) }),
        mutationCache: new MutationCache({ onError: (error) => reportProblem(error) }),
        defaultOptions: {
          queries: {
            retry: (failures) => failures < 1 && !isOffline(),
            refetchOnWindowFocus: true,
            // What was seen stays for half an hour: a screen that is opened again is there at once, and is read anew.
            gcTime: 30 * 60_000,
            // Without a connection nothing waits for one: the last answers are shown, and nothing is saved (UC-38).
            networkMode: "always",
            refetchOnReconnect: true,
            persister: orKept,
          },
          mutations: { networkMode: "always" },
        },
      }),
  );
  useEffect(followConnection, []);
  useEffect(followPresses, []);
  useEffect(() => keepAnswers(client), [client]);
  return (
    <InLanguage>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </InLanguage>
  );
}
