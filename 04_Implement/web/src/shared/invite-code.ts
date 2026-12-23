import { z } from "zod";

/** A–Z and 2–9 without 0, O, 1 and I (BR-39). */
export const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVITE_LENGTH = 6;

/** Upper-cases and drops characters that cannot be in a code. */
export function normalizeInviteInput(raw: string): string {
  return raw
    .toUpperCase()
    .split("")
    .filter((c) => INVITE_ALPHABET.includes(c))
    .join("")
    .slice(0, INVITE_LENGTH);
}

export const inviteCodeSchema = z.object({
  code: z.string().transform(normalizeInviteInput).pipe(z.string().length(INVITE_LENGTH, "MSG24")),
});

/** "li***@gmail.com": first two letters of the local part, then ***. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 2)}***@${domain}`;
}
