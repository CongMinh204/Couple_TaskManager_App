"use client";

import { useEffect, useState } from "react";

/** The time in milliseconds, read again twice a minute: for what follows the clock while the app stays open. */
export function useClock(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
