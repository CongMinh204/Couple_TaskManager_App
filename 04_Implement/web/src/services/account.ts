import type { SessionUserDto, SettingsDto } from "@/server/dtos/session";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import { api } from "./api-client";

export const getSession = () => api<SessionUserDto>("/api/auth/session");
export const signOut = () => api<null>("/api/auth/sign-out", { method: "POST" });
export const getSettings = () => api<SettingsDto>("/api/settings");
export const updateSettings = (patch: UpdateSettingsRequest) =>
  api<SettingsDto>("/api/settings", { method: "PATCH", json: patch });
