"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { reportProblem } from "@/lib/report-problem";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        // The screens say that something went wrong; what it was would be lost without this.
        queryCache: new QueryCache({ onError: (error) => reportProblem(error) }),
        mutationCache: new MutationCache({ onError: (error) => reportProblem(error) }),
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
