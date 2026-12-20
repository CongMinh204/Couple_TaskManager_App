"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { PALETTES, type Palette } from "@/constants/palettes";
import { message } from "@/constants/messages";
import { Icon, type IconName } from "@/components/ui/icons";
import { useSession, useSettings, useUpdateSettings } from "@/hooks/use-account";
import { utcOffsetLabel } from "@/lib/dates";
import { forgetPalette } from "@/lib/palette-storage";
import { Switch } from "@/components/ui/switch";
import { signOut } from "@/services/account";
import { LEAD_MINUTES } from "@/shared/settings-schema";
import { LEAD_OPTIONS, timeZoneOptions, WEEK_START_OPTIONS } from "./settings-options";

const groupTitle = "px-1 pb-1.5 text-[12px] font-semibold uppercase tracking-[.06em] text-ink-muted";
const group = "overflow-hidden rounded-[10px] border border-hairline bg-surface";
const selectClass =
  "max-w-[55%] cursor-pointer appearance-none truncate rounded-md bg-transparent py-1 pr-1 text-right text-sm text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-ink";

export function SettingsScreen() {
  const session = useSession();
  const settings = useSettings();
  const update = useUpdateSettings();
  const router = useRouter();
  const client = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      client.clear();
      forgetPalette();
      router.replace("/login");
    }
  }

  const data = settings.data;
  const me = session.data;

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-3.5 px-[18px] pt-11 pb-8">
      <div className="-ml-2 flex items-center gap-2">
        <Link href="/tasks" aria-label="Quay lại" className="grid size-10 place-items-center rounded-lg hover:bg-track min-[880px]:hidden">
          <Icon name="back" />
        </Link>
        <h2 className="text-[17px] font-bold min-[880px]:pl-2 min-[880px]:text-[30px] min-[880px]:tracking-[-0.02em]">Cài đặt</h2>
      </div>

      {me && (
        <div className="flex items-center gap-3 rounded-[10px] border border-hairline bg-surface p-3">
          <span className="grid size-11 place-items-center rounded-full bg-ink text-[17px] font-bold text-on-ink">
            {me.displayName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <b className="block truncate">{me.displayName}</b>
            <div className="truncate text-[13px] text-ink-muted">{me.email}</div>
          </div>
        </div>
      )}

      {me && (
        <section>
          <div className={groupTitle}>Ghép cặp</div>
          <div className={group}>
            <Link href="/pairing" className="flex items-center gap-3 px-3 py-[11px] hover:bg-track">
              <span className="text-ink-muted"><Icon name="people" /></span>
              <span className="flex-1">Người ấy</span>
              <span className="flex items-center gap-1 text-sm text-ink-muted">
                {me.partner ? me.partner.displayName : "Chưa ghép cặp"}
                <Icon name="chevron" size={16} />
              </span>
            </Link>
            <Link href="/settings/labels" className="flex items-center gap-3 border-t border-hairline px-3 py-[11px] hover:bg-track">
              <span className="text-ink-muted">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l7.9 7.9a1.4 1.4 0 0 1 0 2l-6.1 6.1a1.4 1.4 0 0 1-2 0z" />
                  <circle cx="8.3" cy="8.3" r="1.3" />
                </svg>
              </span>
              <span className="flex-1">Quản lý nhãn</span>
              <Icon name="chevron" size={16} className="text-ink-muted" />
            </Link>
          </div>
        </section>
      )}

      {settings.isError && <p className="text-sm text-danger">Không tải được cài đặt. Kéo xuống hoặc mở lại để thử lại.</p>}

      {data && (
        <>
          <section>
            <div className={groupTitle}>Giao diện</div>
            <div className={`${group} flex flex-col gap-3 p-3`}>
              <div className="flex items-center gap-3">
                <span className="text-ink-muted"><Icon name="palette" /></span>
                Bộ màu
              </div>
              <div role="radiogroup" aria-label="Bộ màu" className="grid grid-cols-3 gap-2">
                {(Object.keys(PALETTES) as Palette[]).map((key) => {
                  const selected = data.settings.palette === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => update.mutate({ palette: key })}
                      className={`flex flex-col items-start gap-1.5 rounded-lg px-2.5 py-2 text-[13px] transition-shadow duration-200 ${
                        selected
                          ? "border border-ink font-semibold shadow-[inset_0_0_0_1px_var(--ink)]"
                          : "border border-[color-mix(in_srgb,var(--ink)_24%,transparent)] font-medium"
                      }`}
                    >
                      <span className="flex gap-0.5">
                        {PALETTES[key].colors.map((c) => (
                          <i key={c} className="block size-2.5 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,.18)]" style={{ background: c }} />
                        ))}
                      </span>
                      {PALETTES[key].label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section>
            <div className={groupTitle}>Thời gian và nhắc nhở</div>
            <div className={group}>
              <Row icon="calendar" label="Ngày đầu tuần">
                <select
                  aria-label="Ngày đầu tuần"
                  className={selectClass}
                  value={data.settings.weekStart}
                  onChange={(e) => update.mutate({ weekStart: Number(e.target.value) })}
                >
                  {WEEK_START_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Row>
              <Row icon="globe" label="Múi giờ">
                <select
                  aria-label="Múi giờ"
                  className={selectClass}
                  value={data.timeZone}
                  onChange={(e) => update.mutate({ timeZone: e.target.value })}
                >
                  {timeZoneOptions(data.timeZone).map((tz) => (
                    <option key={tz} value={tz}>{`${tz.replace(/_/g, " ")} (${utcOffsetLabel(tz)})`}</option>
                  ))}
                </select>
              </Row>
              <Row icon="bell" label="Nhắc trước mặc định">
                <select
                  aria-label="Nhắc trước mặc định"
                  className={selectClass}
                  value={data.settings.defaultLeadMinutes === null ? "" : String(data.settings.defaultLeadMinutes)}
                  onChange={(e) =>
                    update.mutate({
                      defaultLeadMinutes: e.target.value === "" ? null : (Number(e.target.value) as (typeof LEAD_MINUTES)[number]),
                    })
                  }
                >
                  {LEAD_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Row>
              <Row icon="clock" label="Giờ nhắc việc cả ngày">
                <input
                  type="time"
                  aria-label="Giờ nhắc việc cả ngày"
                  className="rounded-md bg-transparent text-right text-sm text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-ink"
                  defaultValue={data.settings.allDayReminderTime}
                  onBlur={(e) => {
                    const value = e.target.value;
                    if (/^\d\d:\d\d$/.test(value) && value !== data.settings.allDayReminderTime) {
                      update.mutate({ allDayReminderTime: value });
                    }
                  }}
                />
              </Row>
            </div>
          </section>

          <section>
            <div className={groupTitle}>Hẹn giờ</div>
            <div className={group}>
              <MinutesRow label="Pomodoro" value={data.settings.pomodoroMinutes} onSave={(v) => update.mutate({ pomodoroMinutes: v })} />
              <MinutesRow label="Nghỉ ngắn" value={data.settings.shortBreakMinutes} onSave={(v) => update.mutate({ shortBreakMinutes: v })} />
              <MinutesRow label="Nghỉ dài" value={data.settings.longBreakMinutes} onSave={(v) => update.mutate({ longBreakMinutes: v })} />
              <Row icon="play" label="Tự chạy phiên kế tiếp">
                <Switch
                  label="Tự chạy phiên kế tiếp"
                  checked={data.settings.autoStartNext}
                  onChange={(v) => update.mutate({ autoStartNext: v })}
                />
              </Row>
            </div>
          </section>

          {update.isError && <p role="alert" className="text-sm text-danger">Chưa lưu được. Kiểm tra kết nối rồi thử lại.</p>}
        </>
      )}

      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className="flex items-center gap-3 rounded-[10px] border border-hairline bg-surface px-3 py-[11px] text-left disabled:opacity-60"
      >
        <span className="text-ink-muted"><Icon name="signOut" /></span>
        Đăng xuất
      </button>
    </main>
  );
}

function Row({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-t border-hairline px-3 py-[11px] first:border-t-0">
      <span className="text-ink-muted"><Icon name={icon} /></span>
      <span className="flex-1">{label}</span>
      {children}
    </div>
  );
}

/** Minutes 1–180 (BR-25); MSG19 under the field when out of range. */
function MinutesRow({ label, value, onSave }: { label: string; value: number; onSave: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const [invalid, setInvalid] = useState(false);
  return (
    <div className="border-t border-hairline px-3 py-[11px] first:border-t-0">
      <div className="flex items-center gap-3">
        <span className="text-ink-muted"><Icon name="timer" /></span>
        <label htmlFor={`min-${label}`} className="flex-1">{label}</label>
        <input
          id={`min-${label}`}
          inputMode="numeric"
          aria-invalid={invalid}
          className="w-14 rounded-md border border-hairline bg-paper px-2 py-1 text-right text-sm outline-none focus:border-ink aria-[invalid=true]:border-danger"
          value={text}
          onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 3))}
          onBlur={() => {
            const n = Number(text);
            const ok = Number.isInteger(n) && n >= 1 && n <= 180;
            setInvalid(!ok);
            if (ok && n !== value) onSave(n);
          }}
        />
        <span className="text-sm text-ink-muted">phút</span>
      </div>
      {invalid && <p className="mt-1 text-right text-[13px] text-danger">{message("MSG19")}</p>}
    </div>
  );
}

