import type { Texts } from "@/i18n/vi";
import { LEAD_MINUTES } from "@/shared/settings-schema";

/** "Nhắc trước mặc định" choices (OI-02). The empty value means no reminder. */
export const leadOptions = ({ tasks: { leads } }: Texts): { value: string; label: string }[] => [
  { value: "", label: leads.none },
  ...LEAD_MINUTES.map((m) => ({ value: String(m), label: leads[m] })),
];

export function timeZoneOptions(current: string): string[] {
  const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return all.includes(current) ? all : [current, ...all];
}
