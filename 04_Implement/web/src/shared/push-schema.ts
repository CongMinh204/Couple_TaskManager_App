import { z } from "zod";

/** The push services of Chrome and most others, Firefox, Safari and Edge. */
const SERVICES = /(^|\.)(googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const endpoint = z.url({ protocol: /^https$/, hostname: SERVICES }).max(1000);
const key = z.string().regex(/^[\w-]+=*$/);

/** What a browser says about itself when it is to get notifications (`PushSubscription.toJSON`). */
export const pushSubscriptionSchema = z.object({ endpoint, keys: z.object({ p256dh: key.max(200), auth: key.max(100) }) });
export type PushSubscriptionRequest = z.infer<typeof pushSubscriptionSchema>;

export const endpointSchema = z.object({ endpoint: z.string().min(1).max(1000) });

/** The server sends to no other address, however it came into the table. */
export const isPushService = (address: string) => endpoint.safeParse(address).success;
