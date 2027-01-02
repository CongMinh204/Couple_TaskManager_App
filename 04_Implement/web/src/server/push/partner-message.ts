import type { Texts } from "@/i18n/vi";
import type { SessionType } from "@/server/dtos/timer";
import type { PushMessage } from "./web-push";

/** `tell` of `change_shared_session()`: what the devices of the partner should hear of. */
export interface PartnerNotice {
  what: "asked" | "joined" | "next";
  partner_id: string;
  session_type: SessionType;
  duration_minutes: number;
}

/** What they say, in the language of their owner. `name` is what the owner calls the other one. */
export function partnerMessage(t: Texts, { what, session_type, duration_minutes }: PartnerNotice, name: string): PushMessage {
  const { asksYou, news } = t.timer.together;
  return {
    title: what === "asked" ? asksYou(name) : news[what](name),
    body: `${t.timer.types[session_type]} · ${t.time.minutes(duration_minutes)}`,
    url: "/timer",
    // The last thing that happened takes the place of the one before, and is heard as well.
    tag: "together",
    renotify: true,
  };
}
