"use client";

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icons";
import { CloseButton, Floating } from "@/components/ui/popup";
import { Toast } from "@/components/ui/toast";
import { message } from "@/constants/messages";
import { useSession, useSettings } from "@/hooks/use-account";
import { useLeaving } from "@/hooks/use-leaving";
import { useMediaQuery } from "@/hooks/use-media-query";
import { usePull } from "@/hooks/use-pull";
import {
  changeSection,
  closePopup,
  closeSection,
  closeSettings,
  openSection,
  openSettings,
  SETTINGS_SECTIONS,
  useSettingsPlace,
  type SettingsSection,
} from "@/hooks/use-settings-place";
import { useLabels } from "@/hooks/use-tasks";
import { changePane, move } from "@/lib/motion";
import { foldSearch } from "@/shared/search";
import type { SessionUserDto, SettingsDto } from "@/server/dtos/session";
import { SettingGroups, type SettingGroup } from "./setting-row";
import { SettingsPopup } from "./settings-popup";
import { sectionHints, useSettingGroups } from "./use-setting-groups";

const SECTIONS: Record<SettingsSection, { label: string; icon: IconName }> = {
  account: { label: "Tài khoản", icon: "user" },
  pairing: { label: "Ghép cặp", icon: "people" },
  general: { label: "Chung", icon: "sliders" },
  reminders: { label: "Nhắc nhở", icon: "bell" },
  timer: { label: "Hẹn giờ", icon: "timer" },
  labels: { label: "Nhãn", icon: "tag" },
  data: { label: "Dữ liệu", icon: "download" },
};
/** A line goes before these. */
const NEW_GROUP: SettingsSection[] = ["general", "data"];

/** Words with marks are looked for as they are ("nhạc" is not "nhắc"); without marks anything that reads the same is found. */
function matches(text: string, find: string): boolean {
  const word = find.trim().toLowerCase();
  return foldSearch(word) === word ? foldSearch(text).includes(word) : text.toLowerCase().includes(word);
}

/** Rows that match, under the names of their sections. All of a section or group whose name matches. */
function search(all: Record<SettingsSection, SettingGroup[]>, find: string): SettingGroup[] {
  return SETTINGS_SECTIONS.flatMap((section) => {
    const { label } = SECTIONS[section];
    const found = all[section].map(({ title, rows, after }) => {
      const whole = matches(`${label}\n${title}`, find);
      return { rows: whole ? rows : rows.filter((r) => matches([r.title, r.detail, r.words].join("\n"), find)), after: whole && after };
    });
    const rows = found.flatMap((g) => g.rows);
    const after = found.flatMap((g) => g.after || []);
    return rows.length || after.length ? [{ title: label, rows, after: after.length > 0 && after.map((a, i) => <Fragment key={i}>{a}</Fragment>) }] : [];
  });
}

/** What one section shows. It slides or settles in when another takes its place (`changePane`). */
function Pane({ level, className, children }: { level: number; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLeaving(ref, changePane);
  return (
    <div ref={ref} data-pane={level} className={className}>
      {children}
    </div>
  );
}

/** The mark under the section that shows, which moves to the next one. */
function Mark({ at }: { at: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const mark = ref.current;
    const row = mark?.parentElement?.querySelector<HTMLElement>("[aria-current=page]");
    if (!mark) return;
    mark.hidden = !row;
    if (!row) return;
    const place = () => {
      const from = mark.offsetHeight ? mark.style.transform : "";
      const to = `translateY(${row.offsetTop}px)`;
      mark.style.height = `${row.offsetHeight}px`;
      mark.style.transform = to;
      if (from && from !== to) move(mark, [{ transform: from }, { transform: to }], { duration: 260, curve: "spring" });
    };
    place();
    // The first time, the window is not on the screen yet: nothing has a size until it is.
    const size = new ResizeObserver(place);
    size.observe(row);
    return () => size.disconnect();
  }, [at]);
  return <span ref={ref} aria-hidden className="pointer-events-none absolute inset-x-3.5 top-0 rounded-[9px] bg-track" />;
}

function OpenSettings({
  me,
  data,
  section,
  popup,
}: {
  me: SessionUserDto;
  data: SettingsDto;
  section: SettingsSection | undefined;
  popup: string | undefined;
}) {
  const wide = useMediaQuery("(min-width: 880px)");
  const [said, setSaid] = useState<string>();
  const [find, setFind] = useState("");
  const groups = useSettingGroups(me, data, setSaid);
  const hints = sectionHints(me, data, useLabels().data?.length);

  const looking = wide && !!find.trim();
  const shown = section ?? (wide ? "account" : undefined);
  const rows = looking ? search(groups, find) : shown && groups[shown];
  const line = (at: SettingsSection, look: string) => NEW_GROUP.includes(at) && <hr className={`border-hairline ${look}`} />;

  return (
    <>
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {wide && (
          <nav
            aria-label="Mục cài đặt"
            className="relative flex w-[248px] flex-none flex-col gap-0.5 overflow-y-auto border-r border-hairline px-3.5 py-4 text-[14px]"
          >
            <Mark at={looking ? "" : (shown ?? "")} />
            <label className="relative mb-3 flex h-[38px] flex-none items-center gap-2.5 rounded-[9px] bg-track px-[11px] text-ink-muted focus-within:shadow-[inset_0_0_0_1px_var(--ink)]">
              <Icon name="search" size={17} />
              <input
                aria-label="Tìm cài đặt"
                placeholder="Tìm cài đặt"
                autoComplete="off"
                value={find}
                onChange={(e) => setFind(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-muted"
              />
            </label>
            {SETTINGS_SECTIONS.map((s) => (
              <Fragment key={s}>
                {line(s, "mx-2.5 my-[9px]")}
                <button
                  type="button"
                  aria-current={s === shown && !looking ? "page" : undefined}
                  onClick={() => {
                    setFind("");
                    changeSection(s);
                  }}
                  className="relative flex h-[38px] flex-none items-center gap-3 rounded-[9px] px-[11px] font-medium hover:bg-surface aria-[current=page]:font-semibold aria-[current=page]:hover:bg-transparent"
                >
                  <Icon name={SECTIONS[s].icon} size={18} />
                  {SECTIONS[s].label}
                </button>
              </Fragment>
            ))}
          </nav>
        )}
        <Pane
          // Another section starts at its top.
          key={looking ? "search" : (shown ?? "")}
          level={shown && !looking ? 1 : 0}
          className="flex min-w-0 flex-1 flex-col gap-[30px] overflow-y-auto overscroll-contain bg-paper px-[18px] pt-[18px] pb-[max(28px,env(safe-area-inset-bottom))] min-[880px]:gap-[34px] min-[880px]:px-7 min-[880px]:py-6"
        >
          {rows && <SettingGroups groups={rows} />}
          {looking && !rows?.length && <p className="text-[14px] text-ink-muted">{message("MSG12")}</p>}
          {!shown && (
            <nav aria-label="Mục cài đặt">
              {SETTINGS_SECTIONS.map((s) => (
                <Fragment key={s}>
                  {line(s, "my-2")}
                  <button type="button" onClick={() => openSection(s)} className="flex min-h-[58px] w-full items-center gap-3.5 text-left">
                    <Icon name={SECTIONS[s].icon} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{SECTIONS[s].label}</span>
                      <span className="text-[13px] text-ink-muted wrap-break-word">{hints[s]}</span>
                    </span>
                    <Icon name="chevron" size={16} />
                  </button>
                </Fragment>
              ))}
            </nav>
          )}
        </Pane>
      </div>
      {section && popup && (
        <SettingsPopup
          key={popup}
          place={`${section}/${popup}`}
          me={me}
          settings={data.settings}
          timeZone={data.timeZone}
          onClose={() => closePopup(section)}
          say={setSaid}
        />
      )}
      {said && (
        <Toast key={said} onDone={() => setSaid(undefined)}>
          {said}
        </Toast>
      )}
    </>
  );
}

/**
 * Settings (SC-13 to SC-16), over any screen: a sheet on phones, where a section takes the place of the list, and
 * a window with the sections beside their rows on computers. Ctrl+, opens it.
 */
export function SettingsWindow() {
  const id = useId();
  const place = useSettingsPlace();
  const me = useSession();
  const settings = useSettings();
  const wide = useMediaQuery("(min-width: 880px)");
  const pull = usePull(wide);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "," || !(e.ctrlKey || e.metaKey) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      openSettings();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (!place) return null;
  const { section, popup } = place;
  const inSection = !wide && section;
  return (
    <Floating
      labelledBy={id}
      big
      onClose={closeSettings}
      onBack={() => {
        if (inSection) closeSection();
        return !!inSection;
      }}
      // On phones a little of the page is left over it: a press there closes it.
      className="inset-x-0 top-[max(var(--clock)-4px,12px)] bottom-0 h-auto max-h-none w-full overflow-hidden rounded-t-[20px] min-[880px]:inset-0 min-[880px]:m-auto min-[880px]:h-[720px] min-[880px]:max-h-[calc(100dvh-48px)] min-[880px]:w-[1040px] min-[880px]:max-w-[calc(100vw-48px)] min-[880px]:rounded-[18px]"
    >
      <div className="flex h-full flex-col">
        <div
          // Pulled down, the sheet of the phone closes.
          {...pull}
          className="flex h-14 flex-none touch-none items-center gap-0.5 border-b border-hairline px-2 min-[880px]:touch-auto min-[880px]:pr-2.5 min-[880px]:pl-[22px]"
        >
          {inSection && (
            <button type="button" aria-label="Quay lại" onClick={closeSection} className="grid size-10 flex-none place-items-center rounded-lg hover:bg-track">
              <Icon name="back" />
            </button>
          )}
          <h2 id={id} className={`flex-1 text-[17px] font-bold min-[880px]:text-[18px] ${inSection || wide ? "" : "pl-3"}`}>
            {inSection ? SECTIONS[section].label : "Cài đặt"}
          </h2>
          <CloseButton label="Đóng cài đặt" />
        </div>
        {me.data && settings.data ? (
          <OpenSettings me={me.data} data={settings.data} section={section} popup={popup} />
        ) : (
          <p role={settings.isError ? "alert" : undefined} className="p-[22px] text-[14px] text-ink-muted">
            {settings.isError || me.isError ? "Không tải được cài đặt. Kiểm tra kết nối rồi mở lại." : "Đang tải…"}
          </p>
        )}
      </div>
    </Floating>
  );
}
