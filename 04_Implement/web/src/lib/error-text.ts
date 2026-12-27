import type { Texts } from "@/i18n/vi";
import { ApiClientError } from "@/services/api-client";

/** What to tell about a change that was not saved: the server's message, or that it needs the network. */
export function errorText({ messages, common }: Texts, error: unknown): string {
  if (!(error instanceof ApiClientError)) return messages.MSG04;
  const { code } = error.error;
  const text = code in messages && messages[code as keyof typeof messages];
  return typeof text === "string" ? text : common.failed;
}

/** The server says that what was asked for is not there. Any other error says nothing about that. */
export const isGone = (error: unknown) => error instanceof ApiClientError && error.error.status === 404;
