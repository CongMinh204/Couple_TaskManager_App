import { describe, expect, it } from "vitest";
import { PALETTES } from "./palettes";

// Mirrors globals.css: paper/ink per palette and the derived muted ink (80% ink + 20% paper).
const ROLES = {
  olive: { paper: "#F1EAD7", ink: "#6F3C06" },
  jungle: { paper: "#FFEEE9", ink: "#04550F" },
  diner: { paper: "#FDFDFF", ink: "#032D65" },
} as const;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], wa: number) => a.map((v, i) => Math.round(v * wa + b[i] * (1 - wa)));
const luminance = (c: number[]) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("palettes", () => {
  it.each(Object.keys(ROLES) as (keyof typeof ROLES)[])("%s uses only its own 4 colours for paper and ink", (key) => {
    const colors = PALETTES[key].colors.map((c) => c.toUpperCase());
    expect(colors).toContain(ROLES[key].paper);
    expect(colors).toContain(ROLES[key].ink);
  });

  it.each(Object.keys(ROLES) as (keyof typeof ROLES)[])("%s text and muted text pass WCAG AA (4.5:1)", (key) => {
    const paper = rgb(ROLES[key].paper);
    const ink = rgb(ROLES[key].ink);
    expect(contrast(ink, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(mix(ink, paper, 0.8), paper)).toBeGreaterThanOrEqual(4.5);
  });
});
