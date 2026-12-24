import { labelStroke } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import type { Who } from "@/hooks/use-statistics";
import type { LabelShare, Measure } from "@/lib/statistics";
import type { BarDto, StatPeriod } from "@/server/dtos/statistics";
import { barName, FILL, MEASURES } from "./stats-format";

const heading = "text-[12px] font-semibold text-ink-muted";

/** Without a label of its own, as "Không gắn việc" in the history. */
const NO_FILL = "border border-ink-muted bg-[repeating-linear-gradient(135deg,var(--track)_0_4px,var(--paper)_4px_8px)]";

const nameOf = ({ label, isPrivate }: LabelShare) => label?.name ?? (isPrivate ? "Việc riêng tư" : "Không có nhãn");

/** Up to so many labels leave room for the amount of each. */
const FEW = 3;

/**
 * SC-12 field 7: what the tasks or the time went to: under the chart on phones, beside it on computers. Large windows
 * have the day with the most there too.
 */
export function LabelShares({
  shares,
  who,
  bars,
  measure,
  period,
}: {
  shares: LabelShare[];
  who: Who;
  bars: BarDto[];
  measure: Measure;
  period: StatPeriod;
}) {
  const { alone } = MEASURES[measure];
  // The latest of equal days.
  const best = bars.reduce((a, b) => (b[measure] >= a[measure] ? b : a));
  return (
    <div className="flex flex-col gap-[9px] border-t border-hairline pt-2.5 min-[880px]:w-[220px] min-[880px]:flex-none min-[880px]:gap-2.5 min-[880px]:border-t-0 min-[880px]:border-l min-[880px]:pt-0 min-[880px]:pl-3.5 min-[1240px]:w-[158px] min-[1600px]:w-[252px] min-[1600px]:gap-3.5 min-[1600px]:pl-[22px]">
      <h2 className={heading}>Theo nhãn</h2>
      {/* A long list does not make the card higher. The scrollbar goes into the space at the right. */}
      <ul className="flex flex-col gap-[9px] min-[880px]:-mr-2.5 min-[880px]:min-h-0 min-[880px]:flex-[1_1_0] min-[880px]:gap-2.5 min-[880px]:overflow-y-auto min-[880px]:pr-2.5 min-[880px]:[scrollbar-width:thin] min-[1600px]:gap-3.5">
        {shares.map((share) => {
          const { label, percent, amount } = share;
          const name = nameOf(share);
          return (
            <li
              key={label?.id ?? name}
              className="grid grid-cols-[100px_1fr_36px] items-center gap-2.5 text-[13px] text-ink-muted min-[880px]:grid-cols-[minmax(0,1fr)_auto] min-[880px]:gap-x-2 min-[880px]:gap-y-1 min-[880px]:leading-[18px]"
            >
              <span title={name} className="flex min-w-0 items-center gap-1">
                {label && <Icon name="tag" size={13} stroke={labelStroke(label.color)} strokeWidth={2.2} className="flex-none" />}
                <span className="truncate">{name}</span>
              </span>
              <span className="h-2.5 overflow-hidden rounded-full bg-track min-[880px]:order-1 min-[880px]:col-span-2 min-[1600px]:h-3">
                <span className={`block h-full rounded-l-full ${label ? FILL[who] : NO_FILL}`} style={{ width: `${percent}%` }} />
              </span>
              <span className="text-right min-[880px]:font-semibold min-[880px]:text-ink">{percent}%</span>
              {shares.length <= FEW && (
                <span className="hidden text-[12px] leading-4 min-[880px]:order-2 min-[880px]:col-span-2 min-[880px]:block">{alone(amount)}</span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="hidden flex-col gap-[3px] border-t border-hairline pt-3 min-[1600px]:[@media(min-height:860px)]:flex">
        <span className={heading}>{period === "year" ? "Tháng" : "Ngày"} nhiều nhất</span>
        <span className="flex items-baseline justify-between gap-2 text-[13px] whitespace-nowrap text-ink-muted">
          {barName(best.date, period)}
          <b className="text-[15px] text-ink">{alone(best[measure])}</b>
        </span>
      </div>
    </div>
  );
}
