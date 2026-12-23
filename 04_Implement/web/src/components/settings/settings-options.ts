import { LEAD_MINUTES } from "@/shared/settings-schema";

export const WEEK_START_OPTIONS = [
  { value: "1", label: "Thứ Hai" },
  { value: "7", label: "Chủ Nhật" },
];

export const LEAD_LABELS: Record<(typeof LEAD_MINUTES)[number], string> = {
  0: "Đúng giờ",
  5: "5 phút",
  15: "15 phút",
  30: "30 phút",
  60: "1 giờ",
  1440: "1 ngày",
};

/** "Nhắc trước mặc định" choices (OI-02). The empty value means no reminder. */
export const LEAD_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Không nhắc" },
  ...LEAD_MINUTES.map((m) => ({ value: String(m), label: LEAD_LABELS[m] })),
];

export function timeZoneOptions(current: string): string[] {
  const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return all.includes(current) ? all : [current, ...all];
}
