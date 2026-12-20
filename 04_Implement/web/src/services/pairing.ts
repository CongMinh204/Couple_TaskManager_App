import type { InviteCodeDto, PairingDto, PartnerDto } from "@/server/dtos/session";
import { api } from "./api-client";

export const getPairing = () => api<PairingDto>("/api/pair");
export const createInvite = () => api<InviteCodeDto>("/api/pair/invites", { method: "POST" });
export const previewInvite = (code: string) => api<PartnerDto>("/api/pair/preview", { method: "POST", json: { code } });
export const joinPair = (code: string) => api<PairingDto>("/api/pair/join", { method: "POST", json: { code } });
export const unpair = () => api<PairingDto>("/api/pair", { method: "DELETE" });
