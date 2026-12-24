import { Icon } from "@/components/ui/icons";
import { labelShares, type Measure } from "@/lib/statistics";
import type { StatPeriod } from "@/server/dtos/statistics";
import { BarChart } from "./bar-chart";
import { LabelShares } from "./label-shares";
import { PersonName } from "./person-name";
import { emptyText, factsOf, MEASURES, type Person } from "./stats-format";

const heading = "text-[12px] font-semibold whitespace-nowrap text-ink-muted";
const row = "flex gap-4 min-[1600px]:gap-8";

/** SC-12 field 5: two numbers of one person, or of both beside each other. */
function Facts({ people, measure, period }: { people: Person[]; measure: Measure; period: StatPeriod }) {
  const facts = people.map((p) => factsOf(p.stats, measure, period));
  if (people.length === 1) {
    return (
      <dl className={row}>
        {facts[0].map(({ label, value, more }) => (
          <div key={label} className="flex min-w-0 flex-col gap-[3px]">
            <dt className={heading}>{label}</dt>
            <dd className="text-[28px] leading-[1.1] font-bold tracking-[-0.02em] whitespace-nowrap min-[880px]:text-[32px] min-[1600px]:text-[38px]">
              {value}
            </dd>
            {more && <dd className="text-[12px] font-semibold min-[880px]:whitespace-nowrap">{more}</dd>}
          </div>
        ))}
      </dl>
    );
  }
  return (
    <dl className={row}>
      {facts[0].map(({ label, more }, i) => (
        <div key={label} className={`flex min-w-0 flex-col gap-1 ${measure === "focusMinutes" && i === 0 ? "flex-[1.25_1_0] max-[339px]:flex-1" : "flex-1"}`}>
          <dt className={heading}>{measure === "focusMinutes" && i === 1 ? `${label} ${more}` : label}</dt>
          <dd className="flex gap-3.5 max-[374px]:gap-2.5 min-[880px]:gap-[22px]">
            {people.map((p, j) => (
              <span key={p.who} className={`flex flex-col ${j ? "min-w-0" : "flex-none"}`}>
                <PersonName person={p} className="gap-[5px] text-[12px] text-ink-muted" />
                <b className="text-[19px] leading-[1.2] tracking-[-0.02em] whitespace-nowrap max-[374px]:text-[16px] min-[880px]:text-[24px] min-[1600px]:text-[30px]">
                  {facts[j][i].value}
                </b>
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** SC-12 fields 5 to 7 for the tasks or the focus time. Two people are compared without labels. */
export function MeasureCard({ people, measure, period }: { people: Person[]; measure: Measure; period: StatPeriod }) {
  const [{ stats, who }] = people;
  const empty = people.every((p) => !p.stats[measure]);
  return (
    <section
      aria-label={MEASURES[measure].title}
      className="flex min-w-0 flex-col gap-3 rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:flex-1 min-[880px]:flex-row min-[880px]:gap-3.5 min-[880px]:px-4 min-[880px]:py-3.5 min-[1600px]:gap-[22px] min-[1600px]:px-5 min-[1600px]:py-[18px]"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3 min-[1600px]:gap-4">
        <Facts people={people} measure={measure} period={period} />
        {empty ? (
          <p className="flex flex-1 flex-col items-center justify-center gap-3 pt-3.5 pb-2.5 text-center text-balance text-ink-muted min-[880px]:py-0">
            <span className="grid size-14 place-items-center rounded-2xl bg-sidebar">
              <Icon name={measure === "completed" ? "stats" : "timer"} size={24} />
            </span>
            {emptyText(measure, period)}
          </p>
        ) : (
          // Another period starts without a picked bar.
          <BarChart key={period} people={people} measure={measure} period={period} />
        )}
      </div>
      {people.length === 1 && !empty && (
        <LabelShares shares={labelShares(stats.byLabel, measure)} who={who} bars={stats.bars} measure={measure} period={period} />
      )}
    </section>
  );
}
