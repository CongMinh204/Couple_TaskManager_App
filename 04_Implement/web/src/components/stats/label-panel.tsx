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

const heading = "text-[12px] font-semibold whitespace-nowrap text-ink-muted";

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

const Go = ({ share, size, className }: { share: LabelShare; size: number; className: string }) => (
  <span className={`flex-none text-ink-muted ${className}`}>
    {share.part.key !== PRIVATE && <Icon name="chevron" size={size} strokeWidth={2} />}
  </span>
);

/** A label with its bar: in one line on phones, in two beside the chart. */
function BarRow({ share, measure, ...row }: RowProps) {
  const t = useTexts();
  return (
    <Row
      share={share}
      {...row}
      className="grid min-h-10 w-full grid-cols-[97px_minmax(0,1fr)_auto_34px_10px] items-center gap-2 text-[13px] min-[880px]:flex min-[880px]:min-h-0 min-[880px]:flex-col min-[880px]:items-stretch min-[880px]:gap-0.5 min-[880px]:py-[3px] min-[880px]:leading-[18px] min-[1600px]:gap-1 min-[1600px]:py-[5px]"
    >
      <span className="contents min-[880px]:flex min-[880px]:items-center min-[880px]:gap-[5px]">
        <span title={shareName(t, share)} className="truncate">
          {shareName(t, share)}
        </span>
        <b className="order-3 text-right min-[880px]:order-none min-[880px]:ml-auto">{share.percent}%</b>
        <Go share={share} size={14} className="order-4 -mr-1 w-3.5 min-[880px]:order-none" />
      </span>
      <span className="contents min-[880px]:flex min-[880px]:items-center min-[880px]:gap-2 min-[880px]:leading-[14px]">
        <span aria-hidden="true" className="order-1 h-3 min-w-0 flex-1 rounded-[4px] bg-track min-[880px]:h-2.5 min-[1600px]:h-3">
          <span
            className="block h-full min-w-3 rounded-[4px] transition-[width] duration-300 ease-[var(--ease)] min-[880px]:min-w-2.5 min-[1600px]:min-w-3"
            style={{ width: `${share.percent}%`, ...swatchStyle(share.part) }}
          />
        </span>
        <span className="order-2 min-w-[46px] flex-none text-right text-[12px] whitespace-nowrap text-ink-muted min-[880px]:min-w-0 min-[1600px]:min-w-[46px]">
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
    <Row share={share} {...row} className={`flex w-full items-center gap-[5px] text-[13px] leading-[17px] min-[1600px]:gap-1.5 ${className}`}>
      <Swatch part={share.part} />
      <span title={shareName(t, share)} className="min-w-0 flex-1 truncate">
        {shareName(t, share)}
      </span>
      <span className="hidden flex-none text-[12px] text-ink-muted min-[1600px]:inline">{measureTexts(t, measure).say(share.amount)}</span>
      <b className="min-[1600px]:min-w-8 min-[1600px]:text-right">{share.percent}%</b>
      <Go share={share} size={12} className="-mr-1 -ml-0.5 w-3 min-[1600px]:w-3.5" />
    </Row>
  );
}

/** All labels as one line, in the colours of the columns. */
const Joined = ({ shares }: { shares: LabelShare[] }) => (
  <span aria-hidden="true" className="relative flex h-2.5 overflow-hidden rounded-[4px] bg-track min-[1600px]:h-3">
    {shares.length > 0 && <Parts shares={shares} way="right" />}
  </span>
);

/** The pressed column over its labels, with the way back to all of them. */
function PressedHeading({ children, more, onBack }: { children: string; more?: ReactNode; onBack: () => void }) {
  const t = useTexts();
  return (
    <div className="flex items-start gap-2">
      <span className="flex min-w-0 flex-1 flex-col leading-[18px]">
        <h2 className="text-[14px] font-bold whitespace-nowrap">{children}</h2>
        {more && <span className="text-[12px] whitespace-nowrap text-ink-muted">{more}</span>}
      </span>
      <button
        type="button"
        aria-label={t.stats.unpress}
        onClick={onBack}
        className="-my-[5px] -mr-1.5 grid size-7 flex-none place-items-center rounded-lg text-ink-muted hover:bg-track"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/** Large windows have room for one more number under the labels. */
function Foot({ title, children, value }: { title: string; children: string; value: string }) {
  return (
    <div className="mt-auto hidden flex-col gap-[3px] border-t border-hairline pt-3 min-[1600px]:[@media(min-height:860px)]:flex">
      <span className={heading}>{title}</span>
      <span className="flex items-baseline justify-between gap-2 text-[13px] whitespace-nowrap text-ink-muted">
        {children}
        <b className="text-[15px] text-ink">{value}</b>
      </span>
    </div>
  );
}

/**
 * SC-12 field 7: what the tasks or the time went to, in the whole span or in the pressed column. Under the chart on
 * phones, beside it on computers. A label opens its tasks.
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
      <span className="text-[12px] whitespace-nowrap text-ink-muted">{wholeText(t, span)}</span>
    </div>
  );
  const place =
    "flex flex-col border-t border-hairline pt-2.5 min-[880px]:w-[220px] min-[880px]:flex-none min-[880px]:border-t-0 min-[880px]:border-l min-[880px]:pt-0 min-[880px]:pl-3.5 min-[1600px]:w-[252px] min-[1600px]:pl-[22px]";

  if (people.length > 1) {
    return (
      <div className={`${place} gap-2 min-[880px]:gap-1 min-[1240px]:w-[168px] min-[1600px]:gap-2.5`}>
        {name ? <PressedHeading onBack={onBack}>{name}</PressedHeading> : all}
        <div className="flex gap-4 min-[880px]:flex-col min-[880px]:gap-1.5 min-[1600px]:gap-3.5">
          {people.map((person) => {
            const amount = (barOf(person) ?? person.stats)[measure];
            const shares = sharesOf(person);
            return (
              <div key={person.who} className="flex min-w-0 flex-[1_1_0] flex-col min-[880px]:flex-none">
                <div className="flex flex-col gap-[5px] pb-1 min-[880px]:gap-1 min-[880px]:pb-0.5 min-[1600px]:gap-[5px] min-[1600px]:pb-[3px]">
                  <span className="flex items-center gap-1.5 text-[13px] leading-[17px]">
                    <PersonName person={person} className="gap-1.5 font-semibold" />
                    <span className="ml-auto text-[12px] whitespace-nowrap text-ink-muted">{amount ? say(amount) : t.stats.nothing}</span>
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
                    className="min-h-9 min-[880px]:h-[17px] min-[880px]:min-h-0 min-[1600px]:h-6"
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
    <div className={`${place} gap-1 min-[880px]:gap-1.5 min-[1600px]:gap-2 ${short ? "min-[1240px]:w-[168px]" : "min-[1240px]:w-[158px]"}`}>
      {bar ? (
        <PressedHeading
          onBack={onBack}
          more={
            <>
              {say(bar[measure])}
              {/* Large windows say this under the labels. */}
              <span className="min-[1600px]:[@media(min-height:860px)]:hidden">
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
        <div className="flex flex-col gap-0.5 min-[1600px]:gap-1">
          <Joined shares={shares} />
          <div className="pt-[3px]">
            {shares.map((share) => (
              <ShortRow key={share.part.key} share={share} {...row} className="h-[22px] min-[1600px]:h-[27px]" />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col min-[880px]:gap-0.5 min-[1600px]:gap-1">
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
