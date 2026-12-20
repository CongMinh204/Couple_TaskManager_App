export interface HeartbeatSummary {
  total: number;
  last24h: number;
  first: string | null;
  last: string | null;
  /** Gaps longer than 3 minutes between consecutive heartbeats (or until now). */
  gaps: { from: string; to: string; minutes: number }[];
}

const GAP_MINUTES = 3;

export function summarizeHeartbeats(sortedTimes: Date[], now: Date): HeartbeatSummary {
  const dayAgo = now.getTime() - 24 * 60 * 60_000;
  const gaps: HeartbeatSummary["gaps"] = [];
  for (let i = 1; i <= sortedTimes.length; i++) {
    const from = sortedTimes[i - 1];
    const to = i < sortedTimes.length ? sortedTimes[i] : now;
    const minutes = (to.getTime() - from.getTime()) / 60_000;
    if (minutes > GAP_MINUTES) {
      gaps.push({ from: from.toISOString(), to: to.toISOString(), minutes: Math.round(minutes) });
    }
  }
  return {
    total: sortedTimes.length,
    last24h: sortedTimes.filter((t) => t.getTime() >= dayAgo).length,
    first: sortedTimes[0]?.toISOString() ?? null,
    last: sortedTimes.at(-1)?.toISOString() ?? null,
    gaps,
  };
}
