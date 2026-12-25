import { useId } from "react";

/** The parts of a sweater's pattern: a stitch for each X. They repeat from left to right. */
const MOTIFS = {
  zigzag: ["X.....", ".X...X", "..X.X.", "...X.."],
  dots: ["X."],
  hearts: [".XX.XX..", "XXXXXXX.", "XXXXXXX.", ".XXXXX..", "..XXX...", "...X...."],
  forest: [
    "X.X.X...............X...",
    ".XXX...............XXX..",
    "..XX..............XXXXX.",
    "XXXX...............XXX..",
    ".XXXX.............XXXXX.",
    "...XXXXXXXX......XXXXXXX",
    "...XXXXXXXXX......XXXXX.",
    "...XXXXXXXX......XXXXXXX",
    "...XX....XX.........X...",
    "...X.X...X.X........X...",
    "...X.X...X.X............",
  ],
  stars: [
    "....X.X.....",
    ".X...X...X..",
    "..X..X..X...",
    "...X.X.X....",
    "X...XXX...X.",
    ".XXXX.XXXX..",
    "X...XXX...X.",
    "...X.X.X....",
    "..X..X..X...",
    ".X...X...X..",
    "....X.X.....",
  ],
  /** Here and there one. */
  plain: ["......X.....", ...Array<string>(5).fill("............"), "X...........", ...Array<string>(5).fill("............")],
};

/** The two halves of a stitch meet at its bottom. */
const stitch = (x: number, y: number) => `M${x} ${y}l.46.34v.68l-.46-.34zm1 0l-.46.34v.68l.46-.34z`;

const DRAWINGS = Object.fromEntries(
  Object.entries(MOTIFS).map(([motif, rows]) => [
    motif,
    rows.map((row, y) => [...row].map((c, x) => (c === "X" ? stitch(x, y) : "")).join("")).join(""),
  ]),
) as Record<keyof typeof MOTIFS, string>;

/** One motif after the other from the top on, each in its colour. `times`: so often, one under the other. */
export type Knit = { motif: keyof typeof MOTIFS; color: string; times?: number }[];

/** A piece so many stitches wide, with an empty row under each motif. A stitch has `unit` pixels. */
export function Knitting({ knit, stitches, unit, className }: { knit: Knit; stitches: number; unit: number; className: string }) {
  const id = useId();
  const heights = knit.map(({ motif, times = 1 }) => times * MOTIFS[motif].length);
  /** Where a part begins; after the last one, how high all of them are. */
  const top = (part: number) => heights.slice(0, part).reduce((sum, height) => sum + height + 1, 0);
  const all = top(knit.length);
  return (
    <svg
      viewBox={`0 0 ${stitches} ${all}`}
      width={stitches * unit}
      height={all * unit}
      aria-hidden="true"
      className={`absolute max-w-none ${className}`}
    >
      {knit.map(({ motif, color }, i) => (
        <g key={i}>
          <pattern id={`${id}${i}`} patternUnits="userSpaceOnUse" y={top(i)} width={MOTIFS[motif][0].length} height={MOTIFS[motif].length}>
            <path d={DRAWINGS[motif]} fill={color} />
          </pattern>
          <rect y={top(i)} width={stitches} height={heights[i]} fill={`url(#${id}${i})`} />
        </g>
      ))}
    </svg>
  );
}
