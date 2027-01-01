import type { SongId } from "@/constants/songs";
import type { Palette } from "@/constants/palettes";
import type { Language } from "@/i18n/languages";
import type { EndBell } from "@/shared/settings-schema";

/** SDD 4.3.2 */
export interface PartnerDto {
  id: string;
  /** The viewer's nickname for them, otherwise `ownName`. */
  displayName: string;
  /** Their name from Google. */
  ownName: string;
  /** Address of the picture they uploaded; null shows their first letter. */
  avatarUrl: string | null;
  timeZone: string;
  /** e.g. "li***@gmail.com" (SC-16 field 9); absent in an invite preview. */
  maskedEmail?: string;
}

export interface SessionUserDto {
  id: string;
  email: string;
  displayName: string;
  /** Address of the uploaded picture; null shows the first letter. */
  avatarUrl: string | null;
  timeZone: string;
  partner: PartnerDto | null;
}

/** Settings values (SDD 2.7.2) in camelCase. */
export interface Settings {
  palette: Palette;
  /** It snows in the Christmas palettes. */
  snowfall: boolean;
  /** There are fireworks, and petals fall, in that of the New Year. */
  fireworks: boolean;
  language: Language;
  weekStart: number;
  defaultLeadMinutes: number | null;
  allDayReminderTime: string;
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartNext: boolean;
  /** The partner sees the running session. */
  shareTimer: boolean;
  focusMusic: boolean;
  /** Songs that are not played. */
  skippedSongs: SongId[];
  endBell: EndBell;
  /** The user's own name for the partner, which only they see. */
  partnerNickname: string | null;
}

/** SDD 4.3.34 */
export interface SettingsDto {
  settings: Settings;
  timeZone: string;
  /** Whether any device of the person gets reminders (UC-18). */
  isReminded: boolean;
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
