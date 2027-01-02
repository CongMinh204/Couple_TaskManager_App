import type { TimerStateDto } from "@/server/dtos/timer";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/**
 * How long an open app waits, in ms, before it asks again what the partner has done (README, J9). Who waits for an
 * answer sees it within the 3, 2, 1. Each time is one of the million calls a month of the free plan of Vercel.
 * `now` is the server's clock; `hidden`: nobody looks at the page.
 */
export function lookPause({ together, recent }: Pick<TimerStateDto, "together" | "recent">, now: number, hidden: boolean): number {
  switch (together?.state) {
    case undefined:
      return 15 * SECOND;
    case "asking":
      return 1.5 * SECOND;
    case "over": {
      const isLong = !recent[0] || now - Date.parse(recent[0].endsAt) > 3 * MINUTE;
      return (isLong ? 10 : 2) * SECOND;
    }
    default:
      return (hidden ? 15 : 5) * SECOND;
  }
}

/** News that came while the phone was locked are still told, those of hours ago are not. */
const FRESH_MS = 10 * MINUTE;

export const isFresh = ({ news, now }: Pick<TimerStateDto, "news" | "now">) => !!news && Date.parse(now) - Date.parse(news.at) < FRESH_MS;

/** The dialog of an invitation that was closed without an answer comes back. */
const openers = new Set<() => void>();
export const showInvitation = () => openers.forEach((open) => open());
export function onShowInvitation(open: () => void) {
  openers.add(open);
  return () => void openers.delete(open);
}
