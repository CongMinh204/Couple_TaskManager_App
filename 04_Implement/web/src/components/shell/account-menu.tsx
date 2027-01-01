"use client";

import { useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Icon, type IconName } from "@/components/ui/icons";
import { LanguageField } from "@/components/ui/language-field";
import { Menu } from "@/components/ui/menu";
import { SwitchMark } from "@/components/ui/switch";
import { Toast } from "@/components/ui/toast";
import { isChristmas, PALETTES, SHOWN_PALETTES } from "@/constants/palettes";
import { songsPlayed } from "@/constants/songs";
import { useSession, useSettings, useSignOut, useUpdateSettings } from "@/hooks/use-account";
import { usePalette } from "@/hooks/use-palette";
import { openSettings } from "@/hooks/use-settings-place";
import { LANGUAGES } from "@/i18n/languages";
import { useTexts } from "@/i18n/use-texts";
import { errorText } from "@/lib/error-text";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";

const isMac = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/** A row that goes somewhere: it closes the menu. `changes`: it needs a connection. */
function Item({
  icon,
  label,
  note,
  opens = false,
  changes = false,
  onClick,
}: {
  icon: IconName;
  label: string;
  note?: string;
  opens?: boolean;
  changes?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      data-changes={changes ? "" : undefined}
      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-medium transition-colors duration-150 ease-(--ease) hover:bg-track"
    >
      <Icon name={icon} />
      <span className="min-w-0 flex-1 wrap-break-word">{label}</span>
      {note && <span className="text-sm font-normal text-ink-muted">{note}</span>}
      {opens && <Icon name="chevron" size={16} className="-ml-1 text-ink-muted" />}
    </button>
  );
}

/** A setting that is on or off, as a whole row. */
function Toggle({ icon, label, checked, onChange }: { icon: IconName; label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      data-changes=""
      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-medium transition-colors duration-150 ease-(--ease) hover:bg-track"
    >
      <Icon name={icon} />
      <span className="min-w-0 flex-1">{label}</span>
      <SwitchMark mini checked={checked} />
    </button>
  );
}

const Line = () => <hr className="mx-3 my-1 border-hairline" />;

/**
 * The menu behind the user's picture (boards "Bấm ảnh đại diện"): the photo, the palettes, the language, the switches
 * that are used much, and the way to Settings. `sidebar`: at the bottom of it, with the menu over the button.
 */
export function AccountMenu({ sidebar = false, className, children }: { sidebar?: boolean; className: string; children?: ReactNode }) {
  const t = useTexts();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<string>();
  const me = useSession().data;
  const settings = useSettings().data?.settings;
  const palette = usePalette();
  const signOut = useSignOut();
  const { mutate } = useUpdateSettings();
  const update = (patch: UpdateSettingsRequest) => mutate(patch, { onError: (e) => setSaid(errorText(t, e)) });

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={t.account.open}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={signOut.isPending}
        onClick={() => setOpen(!open)}
        className={`${className} transition-[scale] duration-150 ease-(--ease) active:scale-[0.97]`}
      >
        {children ?? <Avatar name={me?.displayName ?? ""} src={me?.avatarUrl} size={36} />}
      </button>
      {open && me && (
        <Menu
          field={button}
          label={t.account.title}
          look="rounded-2xl p-2 max-h-[calc(100dvh-16px)] overflow-y-auto overscroll-contain"
          width="w-77 max-w-[calc(100vw-32px)]"
          onClose={() => setOpen(false)}
        >
          <div className="flex items-center gap-3 px-3 pt-4 pb-3">
            <button
              type="button"
              role="menuitem"
              aria-label={t.account.changePhoto}
              onClick={() => openSettings("account", "photo")}
              data-changes=""
              className="relative flex-none rounded-full transition-[scale] duration-150 ease-(--ease) active:scale-[0.97]"
            >
              <Avatar name={me.displayName} src={me.avatarUrl} size={48} />
              <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-popover shadow-[0_0_0_1px_var(--outline)]">
                <Icon name="camera" size={16} />
              </span>
            </button>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-lg font-medium">{me.displayName}</span>
              <span className="truncate text-xs text-ink-muted">{me.email}</span>
            </span>
          </div>
          <div className="flex min-h-11 items-center gap-3 px-3">
            <Icon name="palette" />
            <span className="flex-1 font-medium">{t.settings.palette}</span>
            <span role="group" aria-label={t.settings.palette} data-changes="" className="flex gap-4 pr-1">
              {SHOWN_PALETTES.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={key === palette}
                  aria-label={t.palettes[key]}
                  onClick={() => update({ palette: key })}
                  style={{ background: `linear-gradient(135deg, ${PALETTES[key].colors[0]} 50%, ${PALETTES[key].colors[1]} 50%)` }}
                  // The dot is small: a press a little beside it counts too.
                  className="relative size-6 rounded-full shadow-[inset_0_0_0_1px_var(--outline)] transition-[box-shadow] duration-150 ease-(--ease) after:absolute after:-inset-2 aria-checked:shadow-[0_0_0_2px_var(--popover),0_0_0_4px_var(--ink)]"
                />
              ))}
            </span>
          </div>
          <div data-changes="">
            <LanguageField
              inMenu
              value={t.language}
              onChange={(language) => update({ language })}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-medium transition-colors duration-150 ease-(--ease) hover:bg-track aria-expanded:bg-track"
              after={<Icon name="down" size={16} className="-ml-1 text-ink-muted" />}
            >
              <Icon name="globe" />
              <span className="min-w-0 flex-1">{t.settings.language}</span>
              <span className="text-sm font-normal text-ink-muted">{LANGUAGES[t.language].name}</span>
            </LanguageField>
          </div>
          <Line />
          {settings && (
            <>
              <Item
                icon="note"
                label={t.account.music}
                note={t.account.songs(songsPlayed(settings.skippedSongs))}
                opens
                changes
                onClick={() => openSettings("timer", "songs")}
              />
              {isChristmas(palette) && (
                <Toggle icon="snow" label={t.settings.snow} checked={settings.snowfall} onChange={(snowfall) => update({ snowfall })} />
              )}
              {palette === "newyear" && (
                <Toggle
                  icon="fireworks"
                  label={t.settings.fireworks}
                  checked={settings.fireworks}
                  onChange={(fireworks) => update({ fireworks })}
                />
              )}
              {me.partner && (
                <Toggle
                  icon="eye"
                  label={t.settings.shareTimer}
                  checked={settings.shareTimer}
                  onChange={(shareTimer) => update({ shareTimer })}
                />
              )}
              <Line />
            </>
          )}
          {!me.partner && <Item icon="people" label={t.settings.sections.pairing} onClick={() => openSettings("pairing")} />}
          <Item icon="tag" label={t.settings.sections.labels} onClick={() => openSettings("labels")} />
          <Item
            icon="gear"
            label={t.account.allSettings}
            note={sidebar ? (isMac() ? "⌘," : `${t.account.ctrl}+,`) : undefined}
            onClick={() => openSettings()}
          />
          <Item icon="signOut" label={t.account.signOut} changes onClick={() => signOut.mutate()} />
        </Menu>
      )}
      {said && (
        <Toast key={said} onDone={() => setSaid(undefined)}>
          {said}
        </Toast>
      )}
    </>
  );
}
