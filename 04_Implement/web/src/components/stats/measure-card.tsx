"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import { labelParts, type LabelShare, type Measure } from "@/lib/statistics";
import type { StatSpan } from "@/server/dtos/statistics";
import { BarChart, type Counted } from "./bar-chart";
import { LabelPanel } from "./label-panel";
import { LabelPopup } from "./label-popup";
import { PersonName } from "./person-name";
import { emptyText, factsOf, measureTexts, type Person } from "./stats-format";

const heading = "text-xs whitespace-nowrap text-ink-muted";
/** Digits and units that the four numbers of two people can have in one line, before they get shorter and smaller. */
const LINE = 17;

/** SC-12 field 5: two numbers of one person, or of both beside each other. */
function Facts({ people, measure, span }: { people: Person[]; measure: Measure; span: StatSpan }) {
  const t = useTexts();
  const facts = people.map((p) => factsOf(t, p.stats, measure, span));
  if (people.length === 1) {
    return (
      <dl className="flex gap-4 @min-[560px]:gap-8">
        {facts[0].map(({ label, value, more }, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-1">
            <dt className={heading}>{label}</dt>
            <dd className="text-2xl font-medium whitespace-nowrap">{value}</dd>
            {more && <dd className="text-xs font-medium min-[880px]:whitespace-nowrap">{more}</dd>}
          </div>
        ))}
      </dl>
    );
  }
  const isLong = facts.flat().reduce((sum, { value }) => sum + value.replace(" ", "").length, 0) > LINE;
  const shown = isLong ? people.map((p) => factsOf(t, p.stats, measure, span, true)) : facts;
  return (
    <dl
      className={`grid gap-4 @min-[760px]:gap-8 ${
        measure === "focusMinutes"
          ? "grid-cols-[minmax(min-content,1.25fr)_minmax(min-content,1fr)] max-[339px]:grid-cols-[repeat(2,minmax(min-content,1fr))]"
          : "grid-cols-[repeat(2,minmax(min-content,1fr))]"
      }`}
    >
      {shown[0].map(({ label, more, short }, i) => (
        <div key={i} className="flex min-w-0 flex-col gap-1">
          <dt className={heading}>
            {label}
            {short && (
              <>
                {/* On computers the second card has the least room. */}
                <span className="min-[880px]:@max-[400px]:hidden"> {more}</span>
                <span className="hidden min-[880px]:@max-[400px]:inline">{short}</span>
              </>
            )}
          </dt>
          <dd className="flex gap-3 @min-[760px]:gap-6">
            {people.map((p, j) => (
              <span key={p.who} className={`flex flex-col ${j ? "min-w-0 flex-1" : "flex-none"}`}>
                {/* A long name gets what is left beside the numbers. */}
                <PersonName person={p} className={`gap-2 text-xs text-ink-muted ${j ? "w-0 min-w-[max(100%,68px)]" : ""}`} />
                <b
                  className={`text-lg whitespace-nowrap max-[374px]:text-base ${
                    isLong ? "min-[880px]:@max-[400px]:text-base @min-[900px]:text-2xl" : "@min-[760px]:text-2xl"
                  }`}
                >
                  {shown[j][i].value}
                </b>
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * SC-12 fields 5 to 7 for the tasks or the focus time. The card that `leads` is twice as wide as the other one where the
 * two are beside each other. Its parts follow the width of the card, not of the window.
 */
export function MeasureCard({ people, measure, span, leads = false }: { people: Person[]; measure: Measure; span: StatSpan; leads?: boolean }) {
  const t = useTexts();
  /** The first day of a column. */
  const [pressed, setPressed] = useState<string>();
  const [lit, setLit] = useState<string>();
  const [opened, setOpened] = useState<{ who: Person["who"]; share: LabelShare }>();
  const card = useRef<HTMLElement>(null);
  const goBack = () => {
    // The button that was pressed goes away: the keyboard goes on from the column.
    card.current!.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
    setPressed(undefined);
  };

  const counted = people.map((person): Counted => ({ ...person, parts: labelParts(person.stats.byLabel, measure) }));
  const [{ stats }] = counted;
  const empty = counted.every((person) => !person.stats[measure]);
  // Nothing may be left of what was pressed: a task can be deleted or unticked over the screen.
  const found = stats.bars.findIndex((bar, i) => bar.from === pressed && counted.some((person) => person.stats.bars[i][measure]));
  const at = found < 0 ? undefined : found;
  const owner = counted.find((person) => person.who === opened?.who);

  return (
    <section
      ref={card}
      aria-label={measureTexts(t, measure).title}
      className={`@container flex min-w-0 flex-col rounded-xl border border-hairline bg-surface min-[880px]:flex-1 ${leads ? "min-[1240px]:flex-[2_1_0]" : ""}`}
    >
      <div className="flex flex-1 flex-col gap-3 p-3 min-[880px]:gap-4 min-[880px]:p-4 @min-[560px]:flex-row @min-[760px]:gap-6 @min-[760px]:p-5">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <Facts people={people} measure={measure} span={span} />
          {empty ? (
            <p className="flex flex-1 flex-col items-center justify-center gap-3 pt-4 pb-3 text-center text-balance text-ink-muted min-[880px]:py-0">
              <span className="grid size-12 place-items-center rounded-xl bg-sidebar">
                <Icon name={measure === "completed" ? "stats" : "timer"} size={24} />
              </span>
              {emptyText(t, measure, span, stats.today)}
            </p>
          ) : (
            <BarChart leads={leads} people={counted} measure={measure} span={span} pressed={at === undefined ? undefined : pressed} lit={lit} onPress={setPressed} />
          )}
        </div>
        {!empty && (
          <LabelPanel
            people={counted}
            measure={measure}
            span={span}
            pressed={at}
            onBack={goBack}
            onOpen={({ who }, share) => setOpened({ who, share })}
            onLight={setLit}
          />
        )}
      </div>
      {opened && owner && (
        <LabelPopup
          person={owner}
          named={people.length > 1}
          share={opened.share}
          measure={measure}
          span={span}
          bar={at === undefined ? undefined : owner.stats.bars[at]}
          onClose={() => setOpened(undefined)}
        />
      )}
    </section>
  );
}
