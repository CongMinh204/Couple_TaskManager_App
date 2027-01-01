"use client";

import { useMemo } from "react";
import { labelColor, leadLabel } from "@/components/tasks/task-format";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { LanguageField } from "@/components/ui/language-field";
import { SelectField } from "@/components/ui/select-field";
import { Switch } from "@/components/ui/switch";
import { TimeField } from "@/components/ui/time-field";
import { isChristmas, PALETTES, SHOWN_PALETTES, shownPalette, type Palette } from "@/constants/palettes";
import { songsPlayed } from "@/constants/songs";
import { useSignOut, useUpdateSettings } from "@/hooks/use-account";
import { useClock } from "@/hooks/use-clock";
import { useFocusMusic } from "@/hooks/use-focus-music";
import { useCreateInvite, usePairing } from "@/hooks/use-pairing";
import { openPopup, type SettingsSection } from "@/hooks/use-settings-place";
import { useCompletedCount, useLabels } from "@/hooks/use-tasks";
import { useTexts } from "@/i18n/use-texts";
import type { Texts } from "@/i18n/vi";
import { utcOffsetLabel } from "@/lib/dates";
import { errorText } from "@/lib/error-text";
import { localDate } from "@/lib/task-groups";
import type { SessionUserDto, SettingsDto } from "@/server/dtos/session";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import type { SettingGroup } from "./setting-row";
import { leadOptions, timeZoneOptions } from "./settings-options";
import { useDeviceRow } from "./use-device-row";

const picker =
  "flex h-9 flex-none items-center gap-2 rounded-lg bg-track pr-3 pl-3 text-base font-medium whitespace-nowrap";
const arrow = <Icon name="down" size={16} />;

function PaletteCards({ value, onChange }: { value: Palette; onChange: (palette: Palette) => void }) {
  const t = useTexts();
  return (
    <div role="radiogroup" aria-label={t.settings.palette} className="grid grid-cols-2 gap-2 min-[880px]:grid-cols-4">
      {SHOWN_PALETTES.map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className="flex flex-col items-start gap-1 rounded-lg border border-outline px-3 py-2 text-sm font-medium transition-shadow duration-150 aria-checked:border-ink aria-checked:shadow-[inset_0_0_0_1px_var(--ink)]"
        >
          <span className="flex gap-0.5">
            {PALETTES[key].colors.map((c) => (
              <i key={c} className="block size-3 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_22%,transparent)]" style={{ background: c }} />
            ))}
          </span>
          {t.palettes[key]}
        </button>
      ))}
    </div>
  );
}

/** "Dùng được 1 lần · hết hạn sau 23 giờ 59 phút", counted again twice a minute. */
function useTimeLeft(until: string | undefined): string {
  const t = useTexts();
  const now = useClock();
  if (!until) return "";
  const minutes = Math.floor((Date.parse(until) - now) / 60_000);
  return minutes <= 0 ? t.settings.codeOver : t.settings.codeTime(Math.floor(minutes / 60), minutes % 60);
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
  const t = useTexts();
  const { mutate } = useUpdateSettings();
  const update = (patch: UpdateSettingsRequest) => mutate(patch, { onError: (e) => say(errorText(t, e)) });
  const device = useDeviceRow(say);
  const music = useFocusMusic();
  const signOut = useSignOut();
  const pairing = usePairing();
  const newInvite = useCreateInvite();
  const labels = useLabels();
  const completed = useCompletedCount().data?.count;

  const { partner } = me;
  const palette = shownPalette(settings.palette);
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
      () => say(t.messages.MSG22),
      () => say(t.settings.copyFailed),
    );

  return {
    account: [
      {
        title: t.settings.profile,
        rows: [
          {
            title: t.settings.photo,
            detail: t.settings.photoSeen(partner?.displayName),
            words: t.settings.alsoFoundBy.photo,
            lead: <Avatar name={me.displayName} src={me.avatarUrl} size={40} />,
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("account", "photo")}>
                {t.settings.changePhoto}
              </Button>
            ),
          },
          {
            title: me.displayName,
            detail: t.settings.signedInWith,
            words: t.settings.alsoFoundBy.signOut,
            end: (
              <Button variant="secondary" size="row" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
                <Icon name="signOut" size={16} />
                {t.account.signOut}
              </Button>
            ),
          },
        ],
      },
    ],

    pairing: partner
      ? [
          {
            title: t.settings.partner,
            rows: [
              {
                title: partner.displayName,
                detail: [partner.maskedEmail, pairedAt && t.settings.pairedSince(t.dates.numeric(localDate(new Date(pairedAt), timeZone)))]
                  .filter(Boolean)
                  .join(" · "),
                lead: <Avatar name={partner.ownName} src={partner.avatarUrl} size={40} partner />,
              },
              {
                title: t.settings.nickname,
                detail: t.settings.nicknameSeen(settings.partnerNickname),
                words: t.settings.alsoFoundBy.nickname,
                end: (
                  <Button variant="secondary" size="row" onClick={() => openPopup("pairing", "nickname")}>
                    {settings.partnerNickname ? t.common.change : t.settings.setNickname}
                  </Button>
                ),
              },
              {
                title: t.settings.timeZoneOf(partner.displayName),
                end: <span className="flex-none text-base text-ink-muted">{utcOffsetLabel(partner.timeZone)}</span>,
              },
            ],
          },
          {
            title: t.settings.sharing,
            rows: [
              {
                title: t.settings.shareTimer,
                detail: t.settings.shareTimerWords(partner.displayName),
                words: t.settings.alsoFoundBy.shareTimer,
                end: (
                  <Switch
                    label={t.settings.shareTimer}
                    checked={settings.shareTimer}
                    onChange={(shareTimer) => update({ shareTimer })}
                  />
                ),
              },
            ],
          },
          {
            title: t.settings.unpair,
            rows: [
              {
                title: t.settings.unpairTitle,
                detail: t.settings.unpairWords,
                end: (
                  <Button variant="danger" size="row" onClick={() => openPopup("pairing", "unpair")}>
                    {t.settings.unpair}
                  </Button>
                ),
              },
            ],
          },
        ]
      : [
          {
            title: t.settings.invite,
            rows: [
              {
                title: t.settings.code,
                detail: pairing.isError ? errorText(t, pairing.error) : inviteTime,
                end: <b className="flex-none text-lg tracking-[.12em]">{invite?.code}</b>,
              },
            ],
            after: (
              <div className="flex flex-wrap gap-2 pb-4">
                <Button variant="secondary" size="row" disabled={!invite} onClick={copyCode}>
                  <Icon name="copy" size={16} />
                  {t.settings.copyCode}
                </Button>
                <Button
                  variant="secondary"
                  size="row"
                  disabled={newInvite.isPending}
                  data-changes=""
                  onClick={() => newInvite.mutate(undefined, { onError: (e) => say(errorText(t, e)) })}
                >
                  <Icon name="restore" size={16} />
                  {t.settings.newCode}
                </Button>
              </div>
            ),
          },
          {
            title: t.settings.haveCode,
            rows: [
              {
                title: t.settings.enterCode,
                detail: t.settings.enterCodeWords,
                end: (
                  <Button size="row" onClick={() => openPopup("pairing", "code")}>
                    {t.settings.enterCodeButton}
                  </Button>
                ),
              },
            ],
          },
        ],

    general: [
      {
        title: t.settings.look,
        rows: [
          {
            title: t.settings.palette,
            detail: t.settings.paletteWords,
            words: [t.settings.alsoFoundBy.palette, ...SHOWN_PALETTES.map((key) => t.palettes[key])].join(" "),
            under: <PaletteCards value={palette} onChange={(palette) => update({ palette })} />,
          },
          ...(isChristmas(palette)
            ? [
                {
                  title: t.settings.snow,
                  detail: t.settings.snowWords,
                  words: t.settings.alsoFoundBy.snow,
                  end: <Switch label={t.settings.snow} checked={settings.snowfall} onChange={(snowfall) => update({ snowfall })} />,
                },
              ]
            : []),
          ...(palette === "newyear"
            ? [
                {
                  title: t.settings.fireworks,
                  detail: t.settings.fireworksWords,
                  words: t.settings.alsoFoundBy.fireworks,
                  end: <Switch label={t.settings.fireworks} checked={settings.fireworks} onChange={(fireworks) => update({ fireworks })} />,
                },
              ]
            : []),
          {
            title: t.settings.language,
            detail: t.settings.languageWords(partner?.displayName),
            words: t.settings.alsoFoundBy.language,
            end: <LanguageField value={settings.language} onChange={(language) => update({ language })} className={picker} after={arrow} />,
          },
        ],
      },
      {
        title: t.settings.dateAndTime,
        rows: [
          {
            title: t.settings.weekStart,
            detail: t.settings.weekStartWords,
            end: (
              <SelectField
                label={t.settings.weekStart}
                value={String(settings.weekStart)}
                options={([1, 7] as const).map((day) => ({ value: String(day), label: t.settings.weekStarts[day] }))}
                onChange={(v) => update({ weekStart: Number(v) })}
                className={picker}
                after={arrow}
              />
            ),
          },
          {
            title: t.settings.timeZone,
            detail: t.settings.timeZoneWords(partner?.displayName),
            words: timeZone,
            end: (
              <SelectField
                label={t.settings.timeZone}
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
      { title: t.reminders.title, rows: [device] },
      {
        title: t.settings.taskReminders,
        rows: [
          {
            title: t.settings.lead,
            detail: t.settings.leadWords,
            words: t.settings.alsoFoundBy.reminders,
            end: (
              <SelectField
                label={t.settings.lead}
                value={settings.defaultLeadMinutes === null ? "" : String(settings.defaultLeadMinutes)}
                options={leadOptions(t)}
                onChange={(v) =>
                  update({ defaultLeadMinutes: v === "" ? null : (Number(v) as UpdateSettingsRequest["defaultLeadMinutes"]) })
                }
                className={picker}
                after={arrow}
              />
            ),
          },
          {
            title: t.settings.allDayReminder,
            detail: t.settings.allDayReminderWords,
            words: t.settings.alsoFoundBy.reminders,
            end: (
              <TimeField
                label={t.settings.allDayReminder}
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
        title: t.settings.sessions,
        rows: [
          {
            title: t.settings.lengths,
            detail: t.settings.lengthsNow(settings.pomodoroMinutes, settings.shortBreakMinutes, settings.longBreakMinutes),
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("timer", "lengths")}>
                {t.common.edit}
              </Button>
            ),
          },
          {
            title: t.settings.autoStart,
            detail: t.settings.autoStartWords,
            end: (
              <Switch
                label={t.settings.autoStart}
                checked={settings.autoStartNext}
                onChange={(autoStartNext) => update({ autoStartNext })}
              />
            ),
          },
        ],
      },
      {
        title: t.settings.sound,
        rows: [
          {
            title: t.settings.music,
            detail: t.settings.musicWords,
            words: t.settings.alsoFoundBy.music,
            end: (
              <Switch
                label={t.settings.music}
                checked={settings.focusMusic}
                onChange={(on) => music.turn(on, (e) => say(errorText(t, e)))}
              />
            ),
          },
          {
            title: t.settings.songs,
            detail: t.settings.songsNow(songsPlayed(settings.skippedSongs)),
            words: t.settings.alsoFoundBy.songs,
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("timer", "songs")}>
                {t.settings.chooseSongs}
              </Button>
            ),
          },
          {
            title: t.settings.bell,
            detail: settings.endBell === "off" ? t.settings.bellOff : t.settings.bellNow(t.settings.bells[settings.endBell]),
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("timer", "bell")}>
                {t.common.change}
              </Button>
            ),
          },
        ],
      },
    ],

    labels: [
      {
        title: t.settings.labels,
        rows: (labels.data ?? []).map((label) => ({
          title: label.name,
          detail: t.tasks.count(label.taskCount),
          lead: (
            <span
              className="size-4 flex-none rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_18%,transparent)]"
              style={{ background: labelColor(label.color) }}
            />
          ),
          end: (
            <button
              type="button"
              aria-label={t.settings.editLabelOf(label.name)}
              onClick={() => openPopup("labels", label.id)}
              className="-mr-2 grid size-10 flex-none place-items-center rounded-lg hover:bg-track"
            >
              <Icon name="pencil" />
            </button>
          ),
        })),
        after: (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="row" data-changes="add" onClick={() => openPopup("labels", "new")}>
              <Icon name="plus" size={16} />
              {t.settings.addLabel}
            </Button>
            <span className="text-sm text-ink-muted">{t.settings.ownLabels(partner?.displayName)}</span>
          </div>
        ),
      },
    ],

    data: [
      {
        title: t.settings.backup,
        rows: [
          {
            title: t.settings.export,
            detail: t.settings.exportWords,
            words: t.settings.alsoFoundBy.export,
            offline: true,
            end: (
              <Button variant="secondary" size="row" onClick={() => openPopup("data", "export")}>
                {t.settings.exportButton}
              </Button>
            ),
          },
        ],
      },
      {
        title: t.settings.cleanUp,
        rows: [
          {
            title: t.settings.deleteDone,
            detail: completed === undefined ? t.settings.deleteDoneWords : t.settings.deleteDoneNow(completed),
            end: (
              <Button variant="danger" size="row" disabled={!completed} onClick={() => openPopup("data", "clean")}>
                {t.common.delete}
              </Button>
            ),
          },
        ],
      },
    ],
  };
}

/** Under the name of a section in the list on phones. */
export function sectionHints(t: Texts, { partner }: SessionUserDto, { settings }: SettingsDto, labels: number | undefined): Record<SettingsSection, string> {
  const { hints } = t.settings;
  const lead = settings.defaultLeadMinutes;
  return {
    account: hints.account,
    pairing: partner ? hints.pairedWith(partner.displayName) : hints.notPaired,
    general: hints.general,
    reminders: lead === null ? t.tasks.leads.none : lead === 0 ? t.tasks.remindedAtStart : t.tasks.remindedBefore(leadLabel(t, lead)),
    timer: hints.timer,
    labels: labels === undefined ? "" : hints.labels(labels),
    data: hints.data,
  };
}
