import type { ExportDataDto } from "@/server/dtos/export";
import type { SessionUserDto, SettingsDto } from "@/server/dtos/session";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import { api } from "./api-client";

export const getSession = () => api<SessionUserDto>("/api/auth/session");
export const signOut = () => api<null>("/api/auth/sign-out", { method: "POST" });
/** `image` is the cropped square. */
export const saveAvatar = (image: Blob) => api<null>("/api/avatars", { method: "PUT", body: image });
export const getExport = () => api<ExportDataDto>("/api/export");
export const getSettings = () => api<SettingsDto>("/api/settings");
export const updateSettings = (patch: UpdateSettingsRequest) =>
  api<SettingsDto>("/api/settings", { method: "PATCH", json: patch });
