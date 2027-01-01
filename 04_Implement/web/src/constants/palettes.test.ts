import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blockColors } from "@/components/calendar/block-colors";
import type { TaskDto } from "@/server/dtos/task";
import { LABEL_COLORS } from "@/shared/label-schema";
import { DEFAULT_PALETTE, isChristmas, PALETTES, SHOWN_PALETTES, shownPalette, type Palette } from "./palettes";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
/** The custom properties of the first block with this selector. */
const block = (selector: string) =>
  Object.fromEntries(
    [...css.split(`${selector} {`)[1].split("}")[0].matchAll(/^\s*(--[\w-]+): ([^;]+);/gm)].map(([, name, value]) => [name, value]),
  );
const DERIVED = block(":root,\n.night,\n.night-top,\n.day");

type Color = number[];
const mix = (a: Color, b: Color, part: number): Color => a.map((v, i) => v * part + b[i] * (1 - part));

/** The colours of a palette, or those of the night in it, as the browser works them out. */
function colorsOf(palette: Palette, night = false) {
  const own: Record<string, string> = { ...block('[data-palette="olive"]'), ...DERIVED, ...block(`[data-palette="${palette}"]`) };
  if (night) [own["--paper"], own["--ink"]] = [own["--sky"], own["--cream"]].map((v) => v.replace(/var\((--\w+)\)/, (_, name) => own[name]));
  const read = (value: string): Color => {
    if (value === "white") return [255, 255, 255];
    if (value === "black") return [0, 0, 0];
    if (value.startsWith("#")) return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
    if (value.startsWith("var(")) return read(own[value.slice(4, -1)]);
    const [, a, part, b] = value.replace(" var(--accent-part)", ` ${own["--accent-part"]}`).match(/^color-mix\(in srgb, (\S+) (\d+)%, (.+)\)$/) ?? [];
    if (!a) throw new Error(`not a colour: ${value}`);
    return mix(read(a), read(b), Number(part) / 100);
  };
  return (value: string) => read(/^[a-z]+(-\w+)*$/.test(value) ? `var(--${value})` : value);
}

const luminance = (c: Color) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Color, b: Color) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};
const hex = (c: Color) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

const ALL = Object.keys(PALETTES) as Palette[];

describe.each(ALL)("palette %s", (palette) => {
  const color = colorsOf(palette);

  it("shows in Settings the four colours it has", () => {
    expect([...PALETTES[palette].colors].sort()).toEqual(["paper", "ink", "accent", "accent-2"].map((c) => hex(color(c))).sort());
  });

  // WCAG AA.
  it.each([
    ["ink", "paper"],
    ["ink-muted", "paper"],
  ])("%s can be read on %s", (words, ground) => {
    expect(contrast(color(words), color(ground))).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each(SHOWN_PALETTES)("palette %s, which can be chosen", (palette) => {
  const color = colorsOf(palette);

  it.each([
    ["on-accent", "accent"],
    ["on-accent-2", "accent-2"],
    ["on-danger", "danger"],
    ["danger", "paper"],
    ["danger", "surface"],
    ["ink", "accent-soft"],
    ["ink", "highlight"],
    ["ink-muted", "highlight"],
    ["ink-muted", "track"],
    ["ink-faint", "paper"],
    ["ink-faint", "surface"],
  ])("%s can be read on %s", (words, ground) => {
    expect(contrast(color(words), color(ground))).toBeGreaterThanOrEqual(4.5);
  });

  it.each([...LABEL_COLORS, null])("has readable tasks of label %s in the calendar", (label) => {
    for (const status of ["todo", "done"]) {
      const block = blockColors({ status, label: label && { color: label } } as TaskDto);
      expect(contrast(color(block.color), color(block.background))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives each label its own colour in the calendar", () => {
    for (const status of ["todo", "done"]) {
      const fills = LABEL_COLORS.map((label) => hex(color(blockColors({ status, label: { color: label } } as TaskDto).background)));
      expect(new Set(fills).size).toBe(LABEL_COLORS.length);
    }
  });

  it("can be read at night too", () => {
    const night = colorsOf(palette, true);
    for (const words of ["ink", "ink-muted"]) expect(contrast(night(words), night("sidebar"))).toBeGreaterThanOrEqual(4.5);
  });

  it("gives the bar over the page the colour of what is under it", () => {
    const [tabs, others, line] = PALETTES[palette].bar;
    expect(hex(color("zenith"))).toBe(tabs);
    expect(others).toBe(palette === "yule" ? tabs : hex(color("paper")));
    expect(line).toBe(hex(color("ink")));
  });
});

describe("the palettes that are hidden for now", () => {
  it("cannot be chosen, and only those of Christmas and the New Year can", () => {
    expect(SHOWN_PALETTES).toEqual([...ALL.filter(isChristmas), "newyear"]);
  });

  it("are shown as the usual one, for who has saved them", () => {
    expect(["olive", "jungle", "diner"].map((p) => shownPalette(p as Palette))).toEqual(Array(3).fill(DEFAULT_PALETTE));
    expect(SHOWN_PALETTES.map(shownPalette)).toEqual(SHOWN_PALETTES);
  });
});
