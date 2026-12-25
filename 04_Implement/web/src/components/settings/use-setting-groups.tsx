"use client";

import { useEffect, useMemo, useState } from "react";
import { labelColor, numericDate } from "@/components/tasks/task-format";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { SelectField } from "@/components/ui/select-field";
import { Switch } from "@/components/ui/switch";
import { TimeField } from "@/components/ui/time-field";
import { message } from "@/constants/messages";
import { isChristmas, PALETTES, SHOWN_PALETTES, shownPalette, type Palette } from "@/constants/palettes";
import { SONGS } from "@/constants/songs";
import { useSignOut, useUpdateSettings } from "@/hooks/use-account";
import { useFocusMusic } from "@/hooks/use-focus-music";
import { useCreateInvite, usePairing } from "@/hooks/use-pairing";
import { openPopup, type SettingsSection } from "@/hooks/use-settings-place";
import { useCompletedCount, useLabels } from "@/hooks/use-tasks";
import { utcOffsetLabel } from "@/lib/dates";
import { errorText } from "@/lib/error-text";
import { localDate } from "@/lib/task-groups";
import type { SessionUserDto, SettingsDto } from "@/server/dtos/session";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import type { SettingGroup } from "./setting-row";
import { BELL_LABELS, LEAD_LABELS, LEAD_OPTIONS, timeZoneOptions, WEEK_START_OPTIONS } from "./settings-options";

const picker =
  "flex h-9 flex-none items-center gap-2 rounded-lg bg-track pr-2.5 pl-[13px] text-[14px] font-medium whitespace-nowrap";
const arrow = <Icon name="down" size={15} />;

function PaletteCards({ value, onChange }: { value: Palette; onChange: (palette: Palette) => void }) {
  return (
    <div role="radiogroup" aria-label="Bộ màu" className="grid grid-cols-3 gap-2">
      {SHOWN_PALETTES.map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className="flex flex-col items-start gap-1.5 rounded-lg border border-outline px-2.5 py-2 text-[13px] font-medium transition-shadow duration-200 aria-checked:border-ink aria-checked:font-semibold aria-checked:shadow-[inset_0_0_0_1px_var(--ink)]"
        >
          <span className="flex gap-0.5">
            {PALETTES[key].colors.map((c) => (
              <i key={c} className="block size-2.5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_22%,transparent)]" style={{ background: c }} />
            ))}
          </span>
          {PALETTES[key].label}
        </button>
      ))}
    </div>
  );
}

/** "hết hạn sau 23 giờ 59 phút", counted again twice a minute. */
function useTimeLeft(until: string | undefined): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  if (!until) return "";
  const minutes = Math.floor((Date.parse(until) - now) / 60_000);
  return minutes <= 0
    ? "Mã đã hết hạn, hãy tạo mã mới"
    : `Dùng được 1 lần · hết hạn sau ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

/**
 * Everything in Settings (SC-13 to SC-16), by section. A switch or a list changes the setting at once; the buttons
 * open a popup. `say` shows a short message.
 */
export function useSettingGroups(
  me: SessionUserDto,
  { settings, timeZone }: SettingsDto,
  say: (text: string) => void,
): Record<SettingsSection, SettingGroup[]> {
  const { mutate } = useUpdateSettings();
  const update = (patch: UpdateSettingsRequest) => mutate(patch, { onError: (e) => say(errorText(e)) });
  const music = useFocusMusic();
  const signOut = useSignOut();
  const pairing = usePairing();
  const newInvite = useCreateInvite();
  const labels = useLabels();
  const completed = useCompletedCount().data?.count;

  const { partner } = me;
  const palette = shownPalette(settings.palette);
  const them = partner?.displayName ?? "người ấy";
  const Them = partner?.displayName ?? "Người ấy";
  const invite = pairing.data?.invite;
  const inviteTime = useTimeLeft(invite?.expiresAt);
  const pairedAt = pairing.data?.pairedAt;
  // Hundreds of zones: not on every key pressed in the search.
  const zones = useMemo(
    () => timeZoneOptions(timeZone).map((tz) => ({ value: tz, label: `${tz.replace(/_/g, " ")} (${utcOffsetLabel(tz)})` })),
    [timeZone],
  );

  const copyCode = () =>
    navigator.clipboard.writeText(invite!.code).then(
      () => say(message("MSG22")),
      () => say("Chưa sao chép được. Hãy giữ vào mã để chép."),
    );

  return {
    account: [
      {
        title: "Hồ sơ",
        rows: [
          {
            title: "Ảnh đại diện",
            detail: `${Them} cũng thấy ảnh này`,
            words: "avatar hình",
            lead: <Avatar name={me.displayName} src={me.avatarUrl} size={40} />,
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("account", "photo")}>
                Đổi ảnh
              </Button>
            ),
          },
          {
            title: me.displayName,
            detail: "Đăng nhập bằng Google",
            words: "đăng xuất thoát",
            end: (
              <Button variant="secondary" size="row" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
                <Icon name="signOut" size={16} />
                Đăng xuất
              </Button>
            ),
          },
        ],
      },
    ],

    pairing: partner
      ? [
          {
            title: "Người ấy",
            rows: [
              {
                title: them,
                detail: [partner.maskedEmail, pairedAt && `ghép từ ${numericDate(localDate(new Date(pairedAt), timeZone))}`]
                  .filter(Boolean)
                  .join(" · "),
                lead: <Avatar name={partner.ownName} src={partner.avatarUrl} size={40} partner />,
              },
              {
                title: "Biệt danh",
                detail: `${settings.partnerNickname ?? "Chưa đặt"} · chỉ mình bạn thấy`,
                words: "tên",
                end: (
                  <Button variant="secondary" size="row" onClick={() => openPopup("pairing", "nickname")}>
                    {settings.partnerNickname ? "Đổi" : "Đặt"}
                  </Button>
                ),
              },
              {
                title: `Múi giờ của ${them}`,
                end: <span className="flex-none text-[14px] text-ink-muted">{utcOffsetLabel(partner.timeZone)}</span>,
              },
            ],
          },
          {
            title: "Chia sẻ",
            rows: [
              {
                title: "Chia sẻ phiên đang chạy",
                detail: `${them} thấy đồng hồ và tên việc. Việc riêng tư không hiện tên.`,
                words: "hẹn giờ tập trung",
                end: (
                  <Switch
                    small
                    label="Chia sẻ phiên đang chạy"
                    checked={settings.shareTimer}
                    onChange={(shareTimer) => update({ shareTimer })}
                  />
                ),
              },
            ],
          },
          {
            title: "Hủy ghép cặp",
            rows: [
              {
                title: "Ngừng xem dữ liệu của nhau",
                detail: "Dữ liệu của mỗi người vẫn được giữ",
                end: (
                  <Button variant="danger" size="row" onClick={() => openPopup("pairing", "unpair")}>
                    Hủy ghép cặp
                  </Button>
                ),
              },
            ],
          },
        ]
      : [
          {
            title: "Mời người ấy",
            rows: [
              {
                title: "Mã mời của bạn",
                detail: pairing.isError ? errorText(pairing.error) : inviteTime,
                end: <b className="flex-none text-[20px] tracking-[.12em]">{invite?.code}</b>,
              },
            ],
            after: (
              <div className="flex flex-wrap gap-2 pb-3.5">
                <Button variant="secondary" size="row" disabled={!invite} onClick={copyCode}>
                  <Icon name="copy" size={16} />
                  Sao chép mã
                </Button>
                <Button
                  variant="secondary"
                  size="row"
                  disabled={newInvite.isPending}
                  onClick={() => newInvite.mutate(undefined, { onError: (e) => say(errorText(e)) })}
                >
                  <Icon name="restore" size={16} />
                  Tạo mã mới
                </Button>
              </div>
            ),
          },
          {
            title: "Có mã của người ấy?",
            rows: [
              {
                title: "Nhập mã mời",
                detail: "Mã gồm 6 ký tự do người ấy gửi cho bạn",
                end: (
                  <Button size="row" onClick={() => openPopup("pairing", "code")}>
                    Nhập mã
                  </Button>
                ),
              },
            ],
          },
        ],

    general: [
      {
        title: "Giao diện",
        rows: [
          {
            title: "Bộ màu",
            detail: "Áp dụng trên mọi thiết bị của bạn",
            words: `theme noel giáng sinh ${SHOWN_PALETTES.map((key) => PALETTES[key].label).join(" ")}`,
            under: <PaletteCards value={palette} onChange={(palette) => update({ palette })} />,
          },
          ...(isChristmas(palette)
            ? [
                {
                  title: "Tuyết rơi",
                  detail: "Xong càng nhiều việc, tuyết rơi càng dày",
                  words: "noel giáng sinh bông tuyết hiệu ứng",
                  end: <Switch small label="Tuyết rơi" checked={settings.snowfall} onChange={(snowfall) => update({ snowfall })} />,
                },
              ]
            : []),
        ],
      },
      {
        title: "Ngày giờ",
        rows: [
          {
            title: "Ngày đầu tuần",
            detail: "Dùng cho Lịch và lịch sử theo tuần",
            end: (
              <SelectField
                label="Ngày đầu tuần"
                value={String(settings.weekStart)}
                options={WEEK_START_OPTIONS}
                onChange={(v) => update({ weekStart: Number(v) })}
                className={picker}
                after={arrow}
              />
            ),
          },
          {
            title: "Múi giờ",
            detail: `Giờ của ${them} cũng đổi sang múi giờ này`,
            words: timeZone,
            end: (
              <SelectField
                label="Múi giờ"
                value={timeZone}
                options={zones}
                onChange={(v) => update({ timeZone: v })}
                className={picker}
                after={arrow}
              >
                {utcOffsetLabel(timeZone)}
              </SelectField>
            ),
          },
        ],
      },
    ],

    reminders: [
      {
        title: "Nhắc việc",
        rows: [
          {
            title: "Nhắc trước mặc định",
            detail: "Áp dụng cho việc mới có giờ",
            words: "thông báo",
            end: (
              <SelectField
                label="Nhắc trước mặc định"
                value={settings.defaultLeadMinutes === null ? "" : String(settings.defaultLeadMinutes)}
                options={LEAD_OPTIONS}
                onChange={(v) =>
                  update({ defaultLeadMinutes: v === "" ? null : (Number(v) as UpdateSettingsRequest["defaultLeadMinutes"]) })
                }
                className={picker}
                after={arrow}
              />
            ),
          },
          {
            title: "Giờ nhắc việc cả ngày",
            detail: "Cho việc không đặt giờ",
            words: "thông báo",
            end: (
              <TimeField
                label="Giờ nhắc việc cả ngày"
                value={settings.allDayReminderTime}
                onChange={(v) => update({ allDayReminderTime: v })}
                className={picker}
                after={arrow}
              />
            ),
          },
        ],
      },
    ],

    timer: [
      {
        title: "Phiên",
        rows: [
          {
            title: "Thời lượng",
            detail: `Pomodoro ${settings.pomodoroMinutes} · Nghỉ ngắn ${settings.shortBreakMinutes} · Nghỉ dài ${settings.longBreakMinutes} phút`,
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("timer", "lengths")}>
                Sửa
              </Button>
            ),
          },
          {
            title: "Tự chạy phiên kế tiếp",
            detail: "Hết phiên là sang nghỉ ngay, không hỏi",
            end: (
              <Switch
                small
                label="Tự chạy phiên kế tiếp"
                checked={settings.autoStartNext}
                onChange={(autoStartNext) => update({ autoStartNext })}
              />
            ),
          },
        ],
      },
      {
        title: "Âm thanh",
        rows: [
          {
            title: "Nhạc khi tập trung",
            detail: "Không phát trong giờ nghỉ",
            words: "bài hát",
            end: (
              <Switch
                small
                label="Nhạc khi tập trung"
                checked={settings.focusMusic}
                onChange={(on) => music.turn(on, (e) => say(errorText(e)))}
              />
            ),
          },
          {
            title: "Bài được phát",
            detail: `${SONGS.length - settings.skippedSongs.length || SONGS.length} bài, thứ tự ngẫu nhiên`,
            words: "nhạc bài hát",
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("timer", "songs")}>
                Chọn bài
              </Button>
            ),
          },
          {
            title: "Chuông báo",
            detail: settings.endBell === "off" ? "Đang tắt" : `${BELL_LABELS[settings.endBell]} · khi hết phiên và hết giờ nghỉ`,
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("timer", "bell")}>
                Đổi
              </Button>
            ),
          },
        ],
      },
    ],

    labels: [
      {
        title: "Nhãn của bạn",
        rows: (labels.data ?? []).map((label) => ({
          title: label.name,
          detail: `${label.taskCount} việc`,
          lead: (
            <span
              className="size-3.5 flex-none rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_18%,transparent)]"
              style={{ background: labelColor(label.color) }}
            />
          ),
          end: (
            <button
              type="button"
              aria-label={`Sửa nhãn ${label.name}`}
              onClick={() => openPopup("labels", label.id)}
              className="-mr-2 grid size-10 flex-none place-items-center rounded-lg hover:bg-track"
            >
              <Icon name="pencil" size={18} />
            </button>
          ),
        })),
        after: (
          <div className="mt-[30px] flex flex-wrap items-center gap-3 min-[880px]:mt-[34px]">
            <Button variant="secondary" size="row" onClick={() => openPopup("labels", "new")}>
              <Icon name="plus" size={16} />
              Thêm nhãn
            </Button>
            <span className="text-[13px] text-ink-muted">{Them} có bộ nhãn riêng</span>
          </div>
        ),
      },
    ],

    data: [
      {
        title: "Sao lưu",
        rows: [
          {
            title: "Xuất dữ liệu",
            detail: "Tải việc, thói quen và phiên tập trung của bạn",
            words: "json csv file",
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("data", "export")}>
                Xuất
              </Button>
            ),
          },
        ],
      },
      {
        title: "Dọn dẹp",
        rows: [
          {
            title: "Xóa việc đã hoàn thành",
            detail: completed === undefined ? "Không khôi phục được" : `${completed} việc · không khôi phục được`,
            end: (
              <Button variant="danger" size="row" disabled={!completed} onClick={() => openPopup("data", "clean")}>
                Xóa
              </Button>
            ),
          },
        ],
      },
    ],
  };
}

/** Under the name of a section in the list on phones. */
export function sectionHints({ partner }: SessionUserDto, { settings }: SettingsDto, labels: number | undefined): Record<SettingsSection, string> {
  const lead = settings.defaultLeadMinutes as keyof typeof LEAD_LABELS | null;
  return {
    account: "Ảnh đại diện, đăng xuất",
    pairing: partner ? `Đang ghép với ${partner.displayName}` : "Chưa ghép cặp",
    general: "Bộ màu, ngày giờ",
    reminders: lead === null ? "Không nhắc" : lead === 0 ? "Nhắc đúng giờ" : `Nhắc trước ${LEAD_LABELS[lead]}`,
    timer: "Thời lượng, nhạc, chuông",
    labels: labels === undefined ? "" : `${labels} nhãn`,
    data: "Xuất file, dọn dẹp",
  };
}
