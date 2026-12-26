import type { ReactNode } from "react";

/** One line of Settings. What it is about can be searched: `words` are other names for it. */
export interface SettingRow {
  title: string;
  detail?: string;
  words?: string;
  /** Before the title, like a picture. */
  lead?: ReactNode;
  /** The value or the button at the right. */
  end?: ReactNode;
  /** A control that needs the whole width. */
  under?: ReactNode;
}

export interface SettingGroup {
  title: string;
  rows: SettingRow[];
  /** Buttons for the whole group. */
  after?: ReactNode;
}

function Row({ row: { title, detail, lead, end, under } }: { row: SettingRow }) {
  return (
    <div className={`border-t border-hairline first:border-t-0 ${under ? "flex flex-col gap-2.5 pt-[13px] pb-[15px]" : "py-[13px]"}`}>
      <div className={`flex items-center gap-3.5 ${under ? "" : "min-h-10"}`}>
        {lead}
        <span className="min-w-0 flex-1">
          <span className="block font-medium wrap-break-word">{title}</span>
          {detail && <span className={`block text-[13px] text-ink-muted ${under ? "" : "mt-0.5 leading-[1.4]"}`}>{detail}</span>}
        </span>
        {end}
      </div>
      {under}
    </div>
  );
}

export function SettingGroups({ groups }: { groups: SettingGroup[] }) {
  // The titles are no keys: with another language they are others.
  return groups.map(({ title, rows, after }, i) => (
    <section key={i}>
      <h3 className="mb-1 text-[16px] font-bold">{title}</h3>
      <div>
        {rows.map((row, i) => (
          <Row key={i} row={row} />
        ))}
      </div>
      {after}
    </section>
  ));
}
