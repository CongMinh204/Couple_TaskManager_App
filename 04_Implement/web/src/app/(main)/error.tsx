"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { ProblemPage } from "@/components/problem/problem-page";
import { useSnowfall } from "@/hooks/use-palette";
import { reportProblem } from "@/lib/report-problem";

/** A screen that broke, or a form over one. The sidebar and the tabs go on working. */
export default function ScreenError({ error, retry }: { error: unknown; retry: () => void }) {
  const client = useQueryClient();
  const snow = useSnowfall();
  useEffect(() => reportProblem(error), [error]);

  function again() {
    // What the screen had read may be what broke it.
    client.removeQueries({ type: "inactive" });
    retry();
  }
  return <ProblemPage problem="screen" inApp snow={snow} again={again} />;
}
