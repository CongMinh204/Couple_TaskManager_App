import type { Palette } from "@/constants/palettes";

/** SDD 4.3.2 */
export interface PartnerDto {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  timeZone: string;
  /** e.g. "li***@gmail.com" (SC-16 field 9); absent in an invite preview. */
  maskedEmail?: string;
}

export interface SessionUserDto {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  timeZone: string;
  partner: PartnerDto | null;
}

/** Settings values (SDD 2.7.2) in camelCase. */
export interface Settings {
  palette: Palette;
  weekStart: number;
  defaultLeadMinutes: number | null;
  allDayReminderTime: string;
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartNext: boolean;
}

/** SDD 4.3.34 */
export interface SettingsDto {
  settings: Settings;
  timeZone: string;
}

/** SDD 4.3.38 */
export interface InviteCodeDto {
  code: string;
  expiresAt: string;
}

/** SDD 4.3.39 */
export interface PairingDto {
  paired: boolean;
  partner: PartnerDto | null;
  pairedAt: string | null;
  invite: InviteCodeDto | null;
}
