import { cast, Fireworks, type Kind } from "./fireworks";
import { film, GOLDEN, HEAT, ROSY } from "./light";
import {
  any,
  cos,
  exp,
  floor,
  lasting,
  max,
  min,
  mood,
  PI,
  rand,
  round,
  sharp,
  sheet,
  sin,
  still,
  tone,
  type Point,
} from "./tools";

const OVER_ALL = "position:fixed;inset:0;z-index:50;width:100%;height:100%;pointer-events:none";

// Something is done: sparks fly from its box --------------------------------------

const PAPER = ["var(--accent)", "var(--accent-2)", "color-mix(in srgb, var(--accent) 55%, var(--accent-2))", "var(--base-ink)"];
const SIDE = 150;
/** Around the middle of something that was pressed. */
export function sparksFrom(el: Element) {
  const { x, y, width, height } = el.getBoundingClientRect();
  if (!width) return;
  const k = sharp(1);
  const canvas = sheet(round(SIDE * k));
  const pen = canvas.getContext("2d")!;
  canvas.ariaHidden = "true";
  canvas.style.cssText = `position:fixed;z-index:50;pointer-events:none;width:${SIDE}px;height:${SIDE}px;left:${x + (width - SIDE) / 2}px;top:${y + (height - SIDE) / 2}px`;
  document.body.append(canvas);
  const colors = PAPER.map(tone);
  const bits = Array.from({ length: 34 }, (_, i) => {
    const far = i % 2 ? rand(44, 64) : rand(22, 36);
    const turn = (i * 2 * PI) / 34 + rand(-0.06, 0.06);
    return {
      u: far * cos(turn),
      v: far * sin(turn),
      color: colors[i % 2 ? (i % 4 === 1 ? 0 : 1) : i % 4 ? 2 : 3],
      r: rand(1.5, 2.2),
      life: rand(0.62, 0.95),
    };
  });
  const began = performance.now();
  const draw = (now: number) => {
    const t = max(0, now - began) / 1000;
    const left = bits.filter((b) => t < b.life);
    if (!left.length) return canvas.remove();
    pen.setTransform(k, 0, 0, k, (SIDE / 2) * k, (SIDE / 2) * k);
    pen.clearRect(-SIDE, -SIDE, 2 * SIDE, 2 * SIDE);
    pen.lineCap = "round";
    for (const b of left) {
      const q = t / b.life;
      const at = (s: number): Point => {
        const out = 1 - exp(-5.2 * max(0, s));
        return [b.u * out, b.v * out + 30 * max(0, s) ** 2];
      };
      pen.globalAlpha = 1 - q ** 3;
      pen.strokeStyle = b.color;
      pen.lineWidth = b.r * (1 - 0.45 * q);
      pen.beginPath();
      pen.moveTo(...at(t));
      pen.lineTo(...at(t - 0.09 * (1 - q)));
      pen.stroke();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

// All is done: the page turns to night for a moment, and the last sparks write the year --------

/** How many seconds it takes, when the year begins to appear, and how long it stands. */
const LONG = 6.6;
const YEAR = 2.1;
const STANDS = 2.7;
/** When, what, where on the page, and in which colour. */
const PLAN: [second: number, kind: Kind, x: number, y: number, tint: number][] = [
  [0.15, "willow", 0.24, 0.3, 0],
  [0.7, "ball", 0.78, 0.26, 1],
  [1.15, "heart", 0.5, 0.2, 2],
  [1.55, "saturn", 0.13, 0.2, 3],
  [2, "peony", 0.88, 0.5, 0],
  [2.45, "ball", 0.3, 0.68, 1],
  [2.95, "lotus", 0.1, 0.24, 2],
  [3.45, "cross", 0.9, 0.18, 3],
  [3.9, "palm", 0.18, 0.7, 0],
  [4.35, "crackle", 0.82, 0.68, 1],
  [4.8, "willow", 0.5, 0.74, 2],
];
interface Letter {
  x: number;
  y: number;
  tint: number;
  wait: number;
  flick: number;
  r: number;
  drift: number;
}
/** The middle of the year: in the upper half, or over or under the window that has just opened. */
function lineOfYear(h: number, size: number) {
  const box = [...document.querySelectorAll("dialog[open]")].at(-1)?.getBoundingClientRect();
  const over = box?.top ?? 0;
  const under = box ? h - box.bottom : 0;
  if (max(over, under) < size) return h * 0.4;
  return under > over ? h - under / 2 : over / 2;
}
/** The points of the year, in the letters of the app, and the place from which they fly. */
function yearAt(w: number, h: number) {
  const size = min(w * 0.36, 290);
  const step = size / 24;
  const tall = round(size);
  const middle = lineOfYear(h, size);
  const top = middle - tall / 2;
  const pen = lasting(w, tall);
  const list: Letter[] = [];
  pen.font = `600 ${size}px ${getComputedStyle(document.body).fontFamily}`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText("2027", w / 2, tall / 2);
  const { data } = pen.getImageData(0, 0, w, tall);
  const wide = pen.measureText("2027").width;
  for (let j = 0, y = step; y < tall; y += step * 0.87, j++)
    for (let x = (j % 2) * step * 0.5; x < w; x += step)
      if (data[(round(y) * w + round(x)) * 4 + 3] > 140)
        list.push({
          x: x + rand(-0.8, 0.8),
          y: top + y + rand(-0.8, 0.8),
          tint: floor(((x - w / 2) / wide + 0.5) * 4) % 2 ? ROSY : GOLDEN,
          wait: rand(0, 0.35),
          flick: rand(0, 6),
          r: rand(0.8, 1.2) * (w > 600 ? 2.5 : 1.45),
          drift: rand(-14, 14),
        });
  return { list, from: [w / 2, middle] as Point };
}
/** Sparks fly from the middle, stand as the year, and fall. `s`: the seconds since it began. */
function writeYear({ list, from: [x0, y0] }: ReturnType<typeof yearAt>, s: number, t: number) {
  for (const b of list) {
    const q = min(1, max(0, (s - b.wait) / 0.85));
    if (!q) continue;
    const go = 1 - (1 - q) ** 3;
    const off = max(0, s - STANDS - b.wait);
    const x = x0 + (b.x - x0) * go + b.drift * off;
    const y = y0 + (b.y - y0) * go + 46 * off * off;
    const a = min(1, q * 3) * max(0, 1 - off / 1.1) * (0.62 + 0.38 * cast(floor(t * 12 + b.flick) + b.flick * 97));
    film.light(HEAT, b.tint, 0.72, 4.6 * a, x, y, b.r * 1.45);
    if (q === 1) continue;
    const old = 1 - (1 - max(0, q - 0.09)) ** 3;
    film.trail(
      HEAT,
      b.tint,
      0.5,
      1,
      x,
      y,
      x0 + (b.x - x0) * old,
      y0 + (b.y - y0) * old,
      b.r * 0.9,
      b.r * 0.35,
      2.6 * (1 - q),
      0.3 * (1 - q),
    );
  }
}

let running = false;
/** It ends by itself after some six seconds, or with a touch anywhere: what was touched still works. */
export function party() {
  if (running || still || !mood.fireworks) return;
  running = true;
  const veil = document.createElement("div");
  const canvas = document.createElement("canvas");
  veil.ariaHidden = canvas.ariaHidden = "true";
  veil.style.cssText = `${OVER_ALL};opacity:0;background:linear-gradient(color-mix(in srgb, var(--sky) 55%, black), color-mix(in srgb, var(--sky) 88%, black) 70%, color-mix(in srgb, var(--sky) 82%, var(--accent)))`;
  canvas.style.cssText = OVER_ALL;
  document.body.append(veil, canvas);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  const wide = w > 600;
  let year: ReturnType<typeof yearAt> | undefined;
  const plan = [...PLAN];
  const sky = new Fireworks(canvas, { from: () => h + 6, thick: wide ? 1.35 : 1, rich: wide ? 0.8 : 0.75 }, true);
  [sky.w, sky.h] = [w, h];
  let now = 0;
  sky.more = (_, t) => {
    if (now > YEAR) writeYear((year ??= yearAt(w, h)), now - YEAR, t);
  };
  for (const side of [0, 1])
    sky.fan((side ? 0.96 : 0.04) * w, h + 4, h * 0.62, {
      n: wide ? 9 : 6,
      open: 0.9,
      lean: side ? -0.42 : 0.42,
      tint: side,
      back: !!side,
    });

  const touched = () => {
    if (now > 0.4) now = max(now, LONG - 0.35);
  };
  addEventListener("pointerdown", touched, true);
  let last = performance.now();
  requestAnimationFrame(function draw(time) {
    const dt = min(0.05, max(0, time - last) / 1000);
    last = time;
    now += dt;
    if (now > LONG) {
      removeEventListener("pointerdown", touched, true);
      veil.remove();
      canvas.remove();
      film.rest(canvas.width, canvas.height);
      running = false;
      return;
    }
    const away = min(1, max(0, (LONG - now) / 0.8));
    veil.style.opacity = `${0.95 * min(1, now / 0.5) * away}`;
    canvas.style.opacity = `${away}`;
    while (plan.length && plan[0][0] <= now) {
      const [, kind, x, y, tint] = plan.shift()!;
      sky.launch(x * w, y * h, (wide ? 170 : 104) * rand(0.85, 1.15), kind, tint);
    }
    sky.tick(dt, time / 1000, true);
    requestAnimationFrame(draw);
  });
}
/** What a rocket over the city opens into when something is done. */
export const anyKind = () => any<Kind>(["ball", "peony", "saturn"]);
