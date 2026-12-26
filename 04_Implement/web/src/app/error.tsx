"use client";

import { useEffect } from "react";
import { ProblemPage } from "@/components/problem/problem-page";
import { reportProblem } from "@/lib/report-problem";

/** What is around the screens broke. It needs nothing of the app: that may be what is broken. */
export default function AppError({ error }: { error: unknown }) {
  useEffect(() => reportProblem(error), [error]);
  return <ProblemPage problem="screen" again={() => window.location.reload()} />;
}
