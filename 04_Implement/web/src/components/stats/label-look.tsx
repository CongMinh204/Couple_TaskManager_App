import type { CSSProperties } from "react";
import { labelColor } from "@/components/tasks/task-format";
import { OTHERS, type LabelPart, type LabelShare } from "@/lib/statistics";

/** How much of its colour a label keeps when another one has the same colour already (BR-06). */
const PALE: Record<string, string> = { accent: "32%", "accent-2": "35%", ink: "30%", orange: "35%", pink: "35%", purple: "35%", blue: "35%", green: "35%", brown: "35%" };

const SURFACE = "var(--surface)";
const HATCH = "repeating-linear-gradient(135deg, var(--track) 0 4px, var(--paper) 4px 8px)";

interface Look {
  background: string;
  /** One colour for all of it, where two parts meet. */
  color: string;
}

/** SC-12: the colour of a label. What has none is hatched, as in the focus history. */
function lookOf({ key, labels: [label], shade }: LabelPart): Look {
  if (!label) return { background: HATCH, color: "var(--track)" };
  const plain = (color: string): Look => ({ background: color, color });
  if (key === OTHERS || shade > 1) return plain(SURFACE);
  if (shade === 1) return plain(label.color in PALE ? `color-mix(in srgb, ${labelColor(label.color)} ${PALE[label.color]}, ${SURFACE})` : SURFACE);
  const color = labelColor(label.color);
  // Two colours of a palette can be close to each other: there one of them has fine lines (`--weave`).
  return label.color === "accent" ? { background: `var(--weave), ${color}`, color } : plain(color);
}

/** Something small in the colour of a label, with a line around it. */
export function swatchStyle(part: LabelPart): CSSProperties {
  const line = part.labels.length ? "var(--ink)" : "var(--ink-muted)";
  return { background: lookOf(part).background, boxShadow: `inset 0 0 0 1px ${line}` };
}

export function Swatch({ part, className = "size-2.5 rounded-[3px]" }: { part: LabelPart; className?: string }) {
  return <span aria-hidden="true" className={`flex-none ${className}`} style={swatchStyle(part)} />;
}

/**
 * The shares as parts of one shape, which has the only line there is. They touch each other: a part reaches one pixel
 * under the next one, so that no gap shows at any zoom. Two that look the same get a thin line between them.
 */
export function Parts({ shares, way, lit }: { shares: LabelShare[]; way: "up" | "right"; lit?: string }) {
  const looks = shares.map((share) => lookOf(share.part));
  return (
    <>
      {shares.map(({ part, amount }, i) => {
        const next = looks[i + 1];
        const seam = next && (next.background === looks[i].background ? "var(--ink)" : looks[i].color);
        return (
          <span
            key={part.key}
            className={`min-h-0 min-w-0 transition-opacity duration-[120ms] ${lit && lit !== part.key ? "opacity-[.22]" : ""}`}
            style={{
              flex: `${amount} 1 0`,
              background: looks[i].background,
              boxShadow: seam && `${way === "up" ? "0 -1px" : "1px 0"} 0 0 ${seam}`,
            }}
          />
        );
      })}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_var(--ink)]" />
    </>
  );
}
