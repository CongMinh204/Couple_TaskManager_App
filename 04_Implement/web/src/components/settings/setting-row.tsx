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
  /** A control that needs the whole width, or what there is to know about the one at the right. */
  under?: ReactNode;
  /** What it does needs no connection, or says so itself. */
  offline?: boolean;
}

export interface SettingGroup {
  title: string;
  rows: SettingRow[];
  /** Buttons for the whole group. */
  after?: ReactNode;
}

function Row({ row: { title, detail, lead, end, under, offline } }: { row: SettingRow }) {
  const isCaption = under && !end;
  return (
    <div data-changes={offline ? undefined : ""} className={`border-t border-hairline first:border-t-0 ${under ? "flex flex-col gap-3 pt-3 pb-4" : "py-3"}`}>
      <div className={`flex items-center gap-3 ${isCaption ? "" : "min-h-10"}`}>
        {lead}
        <span className="min-w-0 flex-1">
          <span className="block font-medium wrap-break-word">{title}</span>
          {detail && <span className={`block text-sm text-ink-muted ${isCaption ? "" : "mt-0.5"}`}>{detail}</span>}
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
      <h3 className="mb-2 text-sm text-ink-muted">{title}</h3>
      <div>
        {rows.map((row, i) => (
          <Row key={i} row={row} />
        ))}
      </div>
      {after}
    </section>
  ));
}
