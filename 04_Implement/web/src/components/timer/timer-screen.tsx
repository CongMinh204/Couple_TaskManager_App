"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { TitleNight } from "@/components/shell/title-night";
import { ViewSwitch } from "@/components/shell/view-switch";
import { Icon } from "@/components/ui/icons";
import { PillSwitch } from "@/components/ui/pill-switch";
import { useSession, useSettings } from "@/hooks/use-account";
import { useStopwatch } from "@/hooks/use-stopwatch";
import { useTimerState } from "@/hooks/use-timer";
import { useViewing } from "@/hooks/use-viewing";
import { named } from "@/i18n/named";
import { useTexts } from "@/i18n/use-texts";
import { Countdown } from "./countdown";
import { PartnerTimer } from "./partner-timer";
import { Stopwatch } from "./stopwatch";

const MODES = ["countdown", "stopwatch"] as const;
type Mode = (typeof MODES)[number];

/** As wide as the boards. Windows wider than those are filled instead. */
function Frame({ history = true, children }: { history?: boolean; children?: ReactNode }) {
  const t = useTexts();
  return (
    <main className="px-4 pt-(--top) pb-8 min-[880px]:px-8 min-[880px]:pt-6 min-[880px]:pb-12 wide:flex wide:min-h-(--screen) wide:pb-6">
      <div className="flex max-w-[1040px] flex-col gap-4 wide:max-w-none wide:flex-1">
        <div className="night-top relative flex items-center min-[880px]:gap-3">
          <TitleNight className="-inset-x-4" />
          <h1 className="flex-1 text-2xl font-medium">{t.nav.timer}</h1>
          {history && (
            <>
              <Link href="/timer/history" aria-label={t.history.title} className="grid size-10 place-items-center min-[880px]:hidden">
                <Icon name="history" />
              </Link>
              <Link
                href="/timer/history"
                className="hidden h-9 items-center gap-2 rounded-lg bg-track px-4 text-sm font-medium min-[880px]:inline-flex"
              >
                <Icon name="history" size={16} />
                {t.history.title}
              </Link>
            </>
          )}
        </div>
        {children}
      </div>
    </main>
  );
}

/** Shown until the account and the settings are known. */
export function TimerLoading() {
  return <Frame />;
}

/**
 * SC-07 Hẹn giờ (UC-21, UC-23). Only the owner runs a timer; the partner's view of this tab shows the session
 * they are in and their focus history (UC-24, BR-04).
 */
export function TimerScreen() {
  const t = useTexts();
  const askedTaskId = useSearchParams().get("task") ?? undefined;
  const me = useSession().data;
  const settings = useSettings().data?.settings;
  const { readOnly } = useViewing();
  const timer = useTimerState();
  const watch = useStopwatch();
  const [picked, setPicked] = useState<Mode>();
  /** What was picked before: the switch is inside what it switches, and comes anew with it. */
  const [before, setBefore] = useState<Mode>();
  const isJoined = timer.data?.together?.state === "joined";
  const [wasJoined, setWasJoined] = useState(isJoined);

  if (readOnly) {
    return (
      <Frame history={false}>
        <ViewSwitch />
        <PartnerTimer />
      </Frame>
    );
  }
  if (!me || !settings) return <TimerLoading />;

  // The screen opens on a stopwatch that runs, and stays on it once it is stopped.
  const watching = watch.startedAt !== null && !askedTaskId && !timer.data?.session;
  const mode = picked ?? (watching ? "stopwatch" : "countdown");
  if (!picked) setPicked(mode);
  if (isJoined !== wasJoined) {
    setWasJoined(isJoined);
    if (isJoined) setPicked("countdown");
  }
  const modePill = (
    <PillSwitch
      label={t.timer.mode}
      value={mode}
      options={named(MODES, t.timer.modes)}
      from={before}
      onChange={(next) => {
        setBefore(mode);
        setPicked(next);
      }}
    />
  );

  if (mode === "stopwatch") {
    return (
      <Frame>
        <ViewSwitch />
        <Stopwatch modePill={modePill} />
      </Frame>
    );
  }
  return (
    <Frame>
      <ViewSwitch />
      {timer.data ? (
        <Countdown
          key={askedTaskId}
          state={timer.data}
          settings={settings}
          timeZone={me.timeZone}
          askedTaskId={askedTaskId}
          modePill={modePill}
        />
      ) : (
        <>
          {/* The stopwatch needs no network. */}
          <div className="self-center min-[880px]:self-start">{modePill}</div>
          {timer.isError && (
            <p role="alert" className="text-base text-danger">
              {t.timer.failed}
            </p>
          )}
        </>
      )}
    </Frame>
  );
}
