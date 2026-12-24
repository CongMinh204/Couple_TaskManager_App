/** The flame of a streak as it burns. The still drawings are those of the mockup (`FLAME` and its core). */

type Point = [x: number, y: number];

const { sin } = Math;
const curve = (...points: Point[]) => `C${points.flat().map((n) => Math.round(n * 100) / 100).join(" ")}`;

/**
 * How far the air pushes a point aside at the height `y`: not at all at the foot (21), the most at the tip (3). The
 * speeds have no common measure, so that a flame never repeats itself.
 */
function sway(y: number, t: number, strength: number): number {
  const up = Math.max(0, (21 - y) / 18);
  return strength * up ** 1.5 * (1.05 * sin(4.65 * t - 2.3 * up) + 0.45 * sin(8.83 * t + 1.3 - 3.4 * up) + 0.6 * sin(1.71 * t));
}

/** Points around a smooth joint at the height `joint` move along one line, so that no corner appears. */
const bend =
  (t: number, strength: number, height: (y: number) => number = (y) => y) =>
  (x: number, y: number, joint: number): Point => {
    const slope = sway(joint + 0.5, t, strength) - sway(joint - 0.5, t, strength);
    return [x + sway(joint, t, strength) + slope * (y - joint), height(y)];
  };

/** The outline after `t` seconds. Without strength it is the drawing itself. */
export function flameOutline(t: number, strength: number): string {
  const at = bend(t, strength);
  // The tips lick upwards, each at its own pace; a strong flame is taller.
  const tip: Point = [
    sway(3, t, strength) + 0.45 * strength * sin(9.7 * t),
    strength * (0.85 * sin(7.9 * t + 0.6) + 0.45 * sin(12.6 * t) - 0.5),
  ];
  const side: Point = [
    0.9 * sway(8, t, strength) + 0.35 * strength * sin(8.1 * t + 2),
    strength * (0.95 * sin(6.1 * t + 2.1) + 0.4 * sin(11.3 * t + 1) - 0.3),
  ];
  const dip: Point = [sway(11.2, t, strength), 0.55 * strength * sin(5.2 * t + 4)];
  return `M12 21${[
    curve([8.4, 21], at(6, 18.6, 15.4), at(6, 15.4, 15.4)),
    curve(at(6, 12.3, 15.4), [8.2 + 0.7 * side[0], 10.7 + 0.5 * side[1]], [9.4 + side[0], 8 + side[1]]),
    curve([9.8 + 0.8 * side[0], 9.6 + 0.5 * side[1]], [10.6 + dip[0], 10.6 + dip[1]], [11.7 + dip[0], 11.2 + dip[1]]),
    curve([12 + dip[0], 8 + 0.6 * dip[1] + 0.3 * tip[1]], [13 + 0.8 * tip[0], 5 + 0.8 * tip[1]], [15.5 + tip[0], 3 + tip[1]]),
    curve([15.2 + 0.8 * tip[0], 5.8 + 0.6 * tip[1]], at(19, 8.6, 13.6), at(19, 13.6, 13.6)),
    curve(at(19, 18, 13.6), [15.8, 21], [12, 21]),
  ].join("")}z`;
}

/** The light core, a little behind the outline. */
export function flameCore(t: number, strength: number): string {
  const stretch = 1 + 0.06 * strength * sin(8.4 * t + 1);
  const height = (y: number) => 19.2 - (19.2 - y) * stretch;
  const at = bend(t - 0.12, 0.95 * strength, height);
  const tip: Point = [sway(12.3, t - 0.12, 0.95 * strength) + 0.25 * strength * sin(10.4 * t), 0.6 * strength * sin(7.3 * t)];
  return `M12.4 19.2${[
    curve([10.5, 19.2], at(9.3, 18, 16.4), at(9.3, 16.4, 16.4)),
    curve(at(9.3, 14.7, 16.4), [10.8 + 0.8 * tip[0], height(13.9)], [11.5 + tip[0], height(12.3) + tip[1]]),
    curve([12.5 + 0.8 * tip[0], height(13.7)], at(15.5, 14.6, 16.7), at(15.5, 16.7, 16.7)),
    curve(at(15.5, 18.2, 16.7), [14.2, 19.2], [12.4, 19.2]),
  ].join("")}z`;
}

/** How hot a streak burns: 0 on its first day, 1 from 30 days on. The first days make the most difference. */
export function streakHeat(days: number): number {
  return Math.min(1, Math.max(0, days - 1) / 29) ** 0.75;
}

/**
 * Makes a canvas so many pixels high, and `shape` times as wide. Each change empties it, so an equal one is left out;
 * both sides are compared, because a new canvas has 300 × 150 and its height can be right by chance.
 */
export function sizeCanvas(canvas: { width: number; height: number }, height: number, shape: number) {
  const width = Math.round(height * shape);
  if (canvas.width === width && canvas.height === height) return;
  canvas.width = width;
  canvas.height = height;
}
