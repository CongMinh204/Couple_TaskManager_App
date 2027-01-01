"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useTexts } from "@/i18n/use-texts";
import { PRIVATE } from "@/lib/focus-history";
import { labelShares, largestFirst, type LabelShare, type Measure } from "@/lib/statistics";
import type { BarDto, StatSpan } from "@/server/dtos/statistics";
import type { Counted } from "./bar-chart";
import { Parts, Swatch, swatchStyle } from "./label-look";
import { PersonName } from "./person-name";
import { barName, measureTexts, shareName, wholeText } from "./stats-format";

const heading = "text-xs whitespace-nowrap text-ink-muted";

/** Up to so many labels have a bar of their own on computers. */
const MOST_BARS = 5;

interface RowProps {
  share: LabelShare;
  measure: Measure;
  onOpen: (share: LabelShare) => void;
  onLight: (key?: string) => void;
}

/** A label is a button to its tasks. What is private to the partner only has its hours (BR-05). */
function Row({ share, onOpen, onLight, className, children }: Omit<RowProps, "measure"> & { className: string; children: ReactNode }) {
  const { key } = share.part;
  const lights = { onPointerEnter: () => onLight(key), onPointerLeave: () => onLight(undefined) };
  if (key === PRIVATE) {
    return (
      <span {...lights} className={className}>
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      {...lights}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onLight(key)}
      onBlur={() => onLight(undefined)}
      onClick={() => onOpen(share)}
      className={`text-left ${className}`}
    >
      {children}
    </button>
  );
}

const Go = ({ share, className }: { share: LabelShare; className: string }) => (
  <span className={`flex-none text-ink-muted ${className}`}>
    {share.part.key !== PRIVATE && <Icon name="chevron" size={16} />}
  </span>
);

/** A label with its bar: in one line on phones, in two beside the chart. */
function BarRow({ share, measure, ...row }: RowProps) {
  const t = useTexts();
  return (
    <Row
      share={share}
      {...row}
      className="grid min-h-10 w-full grid-cols-[96px_minmax(0,1fr)_auto_36px_16px] items-center gap-2 text-sm min-[880px]:min-h-8 @min-[560px]:flex @min-[560px]:min-h-0 @min-[560px]:flex-col @min-[560px]:items-stretch @min-[560px]:gap-1 @min-[560px]:py-1"
    >
      <span className="contents @min-[560px]:flex @min-[560px]:items-center @min-[560px]:gap-2">
        <span title={shareName(t, share)} className="truncate">
          {shareName(t, share)}
        </span>
        <b className="order-3 text-right @min-[560px]:order-none @min-[560px]:ml-auto">{share.percent}%</b>
        <Go share={share} className="order-4 -mr-1.5 w-4 @min-[560px]:order-none" />
      </span>
      <span className="contents @min-[560px]:flex @min-[560px]:items-center @min-[560px]:gap-2">
        <span aria-hidden="true" className="order-1 h-3 min-w-0 flex-1 rounded-sm bg-track">
          <span
            className="block h-full min-w-3 rounded-sm"
            style={{ width: `${share.percent}%`, ...swatchStyle(share.part) }}
          />
        </span>
        <span className="order-2 min-w-12 flex-none text-right text-xs whitespace-nowrap text-ink-muted">
          {measureTexts(t, measure).say(share.amount)}
        </span>
      </span>
    </Row>
  );
}

/** A label in one short line. */
function ShortRow({ share, measure, className, ...row }: RowProps & { className: string }) {
  const t = useTexts();
  return (
    <Row share={share} {...row} className={`flex w-full items-center gap-1.5 text-sm ${className}`}>
      <Swatch part={share.part} />
      <span title={shareName(t, share)} className="min-w-0 flex-1 truncate">
        {shareName(t, share)}
      </span>
      <span className="hidden flex-none text-xs text-ink-muted @min-[760px]:inline">{measureTexts(t, measure).say(share.amount)}</span>
      <b className="text-right @min-[760px]:min-w-8">{share.percent}%</b>
      <Go share={share} className="-mr-1.5 -ml-1 w-4" />
    </Row>
  );
}

/** All labels as one line, in the colours of the columns. */
const Joined = ({ shares }: { shares: LabelShare[] }) => (
  <span aria-hidden="true" className="relative flex h-3 overflow-hidden rounded-sm bg-track">
    {shares.length > 0 && <Parts shares={shares} way="right" />}
  </span>
);

/** The pressed column over its labels, with the way back to all of them. */
function PressedHeading({ children, more, onBack }: { children: string; more?: ReactNode; onBack: () => void }) {
  const t = useTexts();
  return (
    <div className="flex items-start gap-2">
      <span className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-base font-medium whitespace-nowrap">{children}</h2>
        {more && <span className="text-xs whitespace-nowrap text-ink-muted">{more}</span>}
      </span>
      <button
        type="button"
        aria-label={t.stats.unpress}
        onClick={onBack}
        className="-my-1 -mr-1 grid size-7 flex-none place-items-center rounded-lg text-ink-muted hover:bg-track"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/** Beside the chart there is room for one more number under the labels. */
function Foot({ title, children, value }: { title: string; children: string; value: string }) {
  return (
    <div className="mt-auto hidden flex-col gap-1 border-t border-hairline pt-3 @min-[560px]:flex">
      <span className={heading}>{title}</span>
      <span className="flex items-baseline justify-between gap-2 text-sm whitespace-nowrap text-ink-muted">
        {children}
        <b className="text-base text-ink">{value}</b>
      </span>
    </div>
  );
}

/**
 * SC-12 field 7: what the tasks or the time went to, in the whole span or in the pressed column. Under the chart in
 * a narrow card, beside it in a wide one. A label opens its tasks.
 */
export function LabelPanel({
  people,
  measure,
  span,
  pressed,
  onBack,
  onOpen,
  onLight,
}: {
  people: Counted[];
  measure: Measure;
  span: StatSpan;
  /** Which column. */
  pressed?: number;
  onBack: () => void;
  onOpen: (person: Counted, share: LabelShare) => void;
  onLight: (key?: string) => void;
}) {
  const t = useTexts();
  const computer = useMediaQuery("(min-width: 880px)");
  const { say } = measureTexts(t, measure);
  const [{ stats }] = people;
  const barOf = (person: Counted): BarDto | undefined => (pressed === undefined ? undefined : person.stats.bars[pressed]);
  const sharesOf = (person: Counted) => largestFirst(labelShares(person.parts, barOf(person)?.labels ?? person.stats.byLabel, measure));
  const bar = barOf(people[0]);
  const name = bar && barName(t, bar, stats.unit, stats.today);
  const all = (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className={heading}>{t.stats.byLabel}</h2>
      <span className="text-xs whitespace-nowrap text-ink-muted">{wholeText(t, span)}</span>
    </div>
  );
  const place =
    "flex flex-col gap-2 border-t border-hairline pt-3 @min-[560px]:w-48 @min-[560px]:flex-none @min-[560px]:border-t-0 @min-[560px]:border-l @min-[560px]:pt-0 @min-[560px]:pl-4 @min-[760px]:w-64 @min-[760px]:pl-6";

  if (people.length > 1) {
    return (
      <div className={place}>
        {name ? <PressedHeading onBack={onBack}>{name}</PressedHeading> : all}
        <div className="flex flex-col gap-4 @min-[354px]:flex-row @min-[354px]:gap-3 @min-[560px]:flex-col @min-[560px]:gap-4">
          {people.map((person) => {
            const amount = (barOf(person) ?? person.stats)[measure];
            const shares = sharesOf(person);
            return (
              <div key={person.who} className="flex min-w-0 flex-col @min-[354px]:flex-[1_1_0] @min-[560px]:flex-none">
                <div className="flex flex-col gap-1 pb-1">
                  <span className="flex items-center gap-2 text-sm">
                    <PersonName person={person} className="gap-2 font-medium" />
                    <span className="ml-auto text-xs whitespace-nowrap text-ink-muted">{amount ? say(amount) : t.stats.nothing}</span>
                  </span>
                  <Joined shares={shares} />
                </div>
                {shares.map((share) => (
                  <ShortRow
                    key={share.part.key}
                    share={share}
                    measure={measure}
                    onOpen={(opened) => onOpen(person, opened)}
                    onLight={onLight}
                    className="min-h-9 min-[880px]:min-h-6"
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const [person] = people;
  const shares = sharesOf(person);
  const short = computer && shares.length > MOST_BARS;
  const row = { measure, onOpen: (share: LabelShare) => onOpen(person, share), onLight };
  // The latest of equal days.
  const best = stats.bars.reduce((a, b) => (b[measure] >= a[measure] ? b : a));
  return (
    <div className={place}>
      {bar ? (
        <PressedHeading
          onBack={onBack}
          more={
            <>
              {say(bar[measure])}
              {/* Beside the chart this is said under the labels. */}
              <span className="@min-[560px]:hidden">
                {" · "}
                {measure === "completed" ? t.stats.onTimeCount(bar.onTime) : t.timer.sessions(bar.sessions)}
              </span>
            </>
          }
        >
          {name!}
        </PressedHeading>
      ) : (
        all
      )}
      {short ? (
        <div className="flex flex-col gap-1">
          <Joined shares={shares} />
          <div className="pt-1">
            {shares.map((share) => (
              <ShortRow key={share.part.key} share={share} {...row} className="h-6" />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          {shares.map((share) => (
            <BarRow key={share.part.key} share={share} {...row} />
          ))}
        </div>
      )}
      {!bar ? (
        <Foot title={t.stats.best[stats.unit]} value={say(best[measure])}>
          {barName(t, best, stats.unit, stats.today)}
        </Foot>
      ) : measure === "completed" ? (
        <Foot title={t.stats.onTime} value={`${Math.round((100 * bar.onTime) / bar.completed)}%`}>{t.stats.onTimeOf(bar.onTime, bar.completed)}</Foot>
      ) : (
        <Foot title={t.stats.sessions} value={t.stats.averageShort(Math.round(bar.focusMinutes / Math.max(1, bar.sessions)))}>
          {t.timer.sessions(bar.sessions)}
        </Foot>
      )}
    </div>
  );
}
