import { GOLD, HOT, litPart, print } from "./drawing";
import type { Fireworks } from "./fireworks";
import { film, GOLDEN, HAZE, TINTS, type Lies } from "./light";
import { MOTIONS } from "./moving";
import { LONG_BIEN, PLACES } from "./places";
import { SHORE } from "./scenery";
import { ceil, dice, max, min, mood, round, sharp, sheet, sin, sizeOf, tone } from "./tools";
import { way, type Stand } from "./way";

/** All that moves in front of the sights: trains and lanterns, what the water shows, the fireworks on the ground, and the light of all fireworks on the walls. */
export class Life {
  private pen: CanvasRenderingContext2D;
  private prints = new Map<string, HTMLCanvasElement>();
  private walls: HTMLCanvasElement[] = [];
  private light = sheet(1);
  private w = 0;
  private h = 0;
  private k = 0;
  /** `big`: in the sidebar. `where` tells where each place is now, `scale` how many times as large the page shows the canvas. */
  constructor(
    private canvas: HTMLCanvasElement,
    private sky: Fireworks,
    private where: (i: number) => Stand,
    private big: boolean,
    private scale: number,
  ) {
    this.pen = canvas.getContext("2d")!;
    // A graphics chip that starts anew has forgotten what was painted
    canvas.addEventListener("contextrestored", () => this.forget());
  }
  private forget() {
    this.prints.clear();
    this.walls.length = 0;
  }
  /** Something painted once at the size it is shown, from `y0` to `y1` of its place. */
  private print(key: string, K: number, y0: number, y1: number, draw: (pen: CanvasRenderingContext2D) => void) {
    let c = this.prints.get(key);
    if (!c) {
      c = sheet(round(220 * K), round((y1 - y0) * K));
      const pen = c.getContext("2d")!;
      pen.setTransform(K, 0, 0, K, 0, -y0 * K);
      draw(pen);
      this.prints.set(key, c);
    }
    return c;
  }
  /** How a place lies on this canvas. */
  private lies(i: number): Lies {
    const [x, y, s, flip = 1] = this.big ? [0, 0, 1] : PLACES[i].view;
    const { k, h } = this;
    return [k * s * flip, k * s, k * x, k * (h - (this.big ? 419 : 95) + y)];
  }
  private bridge() {
    return this.print("bridge", this.lies(3)[1], 150, 300, (p) => print(p, LONG_BIEN.near));
  }
  /** Where a place can be lit: its walls in white. */
  private wall(i: number) {
    let c = this.walls[i];
    if (!c) {
      c = this.walls[i] = sheet(this.canvas.width, this.canvas.height);
      const p = c.getContext("2d")!;
      const [a, b, x, y] = this.lies(i);
      p.setTransform(a, 0, 0, b, x, y);
      p.fillStyle = "white";
      p.fill(litPart(PLACES[i].main(this.big)));
    }
    return c;
  }
  /** What the water shows of a place, upside down. */
  private glass(i: number) {
    return this.print(`glass ${i}`, this.k, SHORE, 336, (p) => {
      for (const [foot, squash, art] of PLACES[i].glass) {
        p.save();
        if (squash) {
          p.beginPath();
          p.rect(-10, foot, 240, 90);
          p.clip();
          p.translate(0, foot);
          p.scale(1, -squash);
          p.translate(0, -foot);
        }
        print(p, art());
        p.restore();
      }
    });
  }
  /** Paints what is painted once, so that nothing has to wait for it when a tab is opened. */
  prepare(i: number) {
    if (!this.w) return;
    this.wall(i);
    if (this.big) this.glass(i);
    if (i === 3) this.bridge();
  }
  tick(t: number) {
    const { canvas, pen, sky, big } = this;
    const [w, h] = sizeOf(canvas);
    if (!w || !h) return;
    const k = sharp(this.scale);
    if (w !== this.w || h !== this.h || k !== this.k) {
      [this.w, this.h, this.k] = [w, h, k];
      canvas.width = round(w * k);
      canvas.height = round(h * k);
      this.forget();
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    MOTIONS.forEach((motion, i) => {
      const [dx, part] = this.where(i);
      if (!part) return;
      const at = this.lies(i);
      at[2] += k * dx;
      pen.setTransform(at[0], 0, 0, at[1], at[2], at[3]);
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = "source-over";
      if (big) this.water(i, k, t);
      motion.move(pen, t, big, () => pen.drawImage(this.bridge(), 0, 150, 220, 150));
      const second = sky.clock;
      const heat = mood.fireworks && i === way.to ? motion.heat(second) : 0;
      this.shine(i, k * dx, heat, t);
      if (heat) {
        motion.fire(t, second, big);
        film.paint(pen, canvas.width, canvas.height, at, "lighter", 0.8);
      }
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = "source-over";
    });
  }
  /** The light of the bursts on the walls, strongest where they are near; and that of the fires on the ground. */
  private shine(i: number, dx: number, heat: number, t: number) {
    const { canvas, pen, sky, light, big, k } = this;
    const W = canvas.width;
    const H = canvas.height;
    const lamps = sky.glows
      .filter((g) => g.light > 0.03)
      .sort((a, b) => b.light - a.light)
      .slice(0, 5);
    if (!lamps.length && !heat) return;
    const wall = this.wall(i);
    const p = light.getContext("2d")!;
    if (light.width !== W || light.height !== H) {
      light.width = W;
      light.height = H;
    }
    p.globalCompositeOperation = "source-over";
    p.clearRect(0, 0, W, H);
    p.globalCompositeOperation = "lighter";
    for (const g of lamps) {
      const r = k * (big ? 210 + g.size * 1.6 : 120 + g.size * 1.6);
      const x = k * g.x;
      const y = k * (g.y - sky.h + this.h);
      p.globalAlpha = min(1, 0.72 * g.light);
      p.drawImage(HAZE[g.tint], x - r, y - r, 2 * r, 2 * r);
    }
    if (heat) {
      p.globalAlpha = heat * (0.13 + 0.02 * sin(t * 19) + 0.02 * sin(t * 31));
      p.fillStyle = TINTS[GOLDEN];
      p.fillRect(0, 0, W, H);
    }
    p.globalAlpha = 1;
    p.globalCompositeOperation = "destination-in";
    p.drawImage(wall, dx, 0);
    pen.save();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = "lighter";
    pen.drawImage(light, 0, 0);
    pen.restore();
  }
  /** The place upside down in thin strips that move, and above it the fireworks. */
  private water(i: number, k: number, t: number) {
    const { pen, sky } = this;
    const y0 = SHORE;
    const y1 = 336;
    const glass = this.glass(i);
    for (let y = 0; y < y1 - y0; y += 1.5) {
      pen.globalAlpha = 0.62 - (0.4 * y) / (y1 - y0);
      pen.drawImage(
        glass,
        0,
        round(y * k),
        glass.width,
        ceil(1.5 * k),
        sin(t * 1.9 + y * 0.62) * (0.35 + y / 34) + 0.6 * sin(t * 1.1 + y * 0.23),
        y0 + y,
        220,
        1.6,
      );
    }
    if (sky.k) {
      const K = sky.k;
      const from = (sky.h - 420 + SHORE - 24) * K;
      pen.globalCompositeOperation = "lighter";
      for (const g of sky.glows) {
        const a = g.light;
        if (a < 0.04) continue;
        const r = g.size * 1.4;
        pen.globalAlpha = 0.55 * a;
        pen.drawImage(HAZE[g.tint], 0, 32, 64, 32, g.x - r, y0, 2 * r, 66);
      }
      pen.globalAlpha = 0.85;
      for (let y = 0; y < 56; y += 2) {
        const at = from - (y + 2) * 4.8 * K;
        if (at < 0) break;
        pen.drawImage(
          sky.canvas,
          0,
          at,
          sky.canvas.width,
          9.6 * K,
          1.8 * sin(t * 2.2 + y * 0.5) * (0.5 + y / 30),
          y0 + y,
          220,
          2,
        );
      }
      pen.globalCompositeOperation = "source-over";
    }
    for (let n = 0; n < 20; n++) {
      const x = dice(n * 3 + i) * 210;
      const y = SHORE + 5 + dice(n * 5 + i) * 48;
      pen.globalAlpha = max(0, 0.5 * sin(t * (0.8 + dice(n)) + n * 2.1));
      pen.fillStyle = tone(n % 3 ? GOLD : HOT);
      pen.fillRect(x, y - 0.5, 5 + 14 * dice(n * 7), 1);
    }
    pen.globalAlpha = 1;
    MOTIONS[i].behind?.(pen, t);
    for (const [x0, x1, top, foot] of PLACES[i].dry) pen.clearRect(x0, top, x1 - x0, foot - top);
  }
}
