import type { PushSubscriptionRequest } from "@/shared/push-schema";
import { api } from "./api-client";

const PATH = "/api/push-subscriptions";

export const addDevice = (device: PushSubscriptionRequest) => api<null>(PATH, { method: "POST", json: device });
export const keepDevice = (device: PushSubscriptionRequest) => api<null>(PATH, { method: "PUT", json: device });
export const removeDevice = (endpoint: string) => api<null>(PATH, { method: "DELETE", json: { endpoint } });
