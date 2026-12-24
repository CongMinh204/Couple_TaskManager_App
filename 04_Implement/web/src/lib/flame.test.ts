import { describe, expect, it } from "vitest";
import { FLAME, FLAME_CORE } from "@/components/ui/icons";
import { flameCore, flameOutline, sizeCanvas, streakHeat } from "./flame";

/** The points of a path of M, C, c and z, without the way it is written. */
function points(path: string): number[] {
  const found: number[] = [];
  let at = [0, 0];
  for (const [, command, list] of path.matchAll(/([MCcz])([^MCcz]*)/g)) {
    const numbers = (list.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    for (let i = 0; i < numbers.length; i += command === "M" ? 2 : 6) {
      const from = at;
      const step = numbers.slice(i, i + (command === "M" ? 2 : 6)).map((n, k) => (command === "c" ? from[k % 2] + n : n));
      found.push(...step);
      at = step.slice(-2);
    }
  }
  return found.map((n) => Math.round(n * 100) / 100);
}
const moments = Array.from({ length: 400 }, (_, i) => i * 0.137);

describe("the flame of a streak", () => {
  it("is the drawing of the mockup while it stands still", () => {
    expect(points(flameOutline(12.3, 0))).toEqual(points(FLAME));
    expect(points(flameCore(12.3, 0))).toEqual(points(FLAME_CORE));
  });

  it("keeps its foot, and stays near its place at any strength", () => {
    for (const t of moments) {
      const all = points(flameOutline(t, 2.1));
      expect(all.slice(0, 2)).toEqual([12, 21]);
      expect(all.slice(-2)).toEqual([12, 21]);
      const [xs, ys] = [0, 1].map((k) => all.filter((_, i) => i % 2 === k));
      expect(Math.min(...xs)).toBeGreaterThan(3);
      expect(Math.max(...xs)).toBeLessThan(24);
      expect(Math.min(...ys)).toBeGreaterThan(-3);
      expect(Math.max(...ys)).toBeLessThanOrEqual(21.05);
    }
  });

  it("moves more the stronger it is", () => {
    const reach = (strength: number) => {
      const tips = moments.map((t) => points(flameOutline(t, strength))[24]);
      return Math.max(...tips) - Math.min(...tips);
    };
    expect(reach(0.5)).toBeGreaterThan(1);
    expect(reach(1.6)).toBeGreaterThan(2.5 * reach(0.5));
  });

  it("is hotter with every day up to a month", () => {
    const heat = Array.from({ length: 41 }, (_, days) => streakHeat(days));
    expect([heat[0], heat[1], heat[30], heat[40]]).toEqual([0, 0, 1, 1]);
    for (let days = 2; days <= 30; days++) expect(heat[days]).toBeGreaterThan(heat[days - 1]);
    expect(heat[7]).toBeGreaterThan(0.25);
  });

  it("is not squeezed on a new canvas whose height is right by chance", () => {
    const canvas = { width: 300, height: 150 };
    sizeCanvas(canvas, 150, 0.8);
    expect(canvas).toEqual({ width: 120, height: 150 });
    // An equal size would empty the canvas for nothing.
    sizeCanvas(Object.freeze(canvas), 150, 0.8);
  });
});
