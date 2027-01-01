import { ceil, cos, exp, lasting, max, min, mix, random, rgb, round, sheet, sin, type Rgb } from "./tools";

/** Gold, rose, cream, ruby; the amber of dying gold, white heat; silver, violet, and the last red of an ember. All are colours of the palette or mixes of them. */
export const RGB: Rgb[] = [
  "var(--accent-2)",
  "color-mix(in srgb, var(--accent) 74%, white)",
  "color-mix(in srgb, var(--accent-2) 26%, white)",
  "color-mix(in srgb, var(--accent) 93%, white)",
  "color-mix(in srgb, var(--accent-2) 62%, var(--accent))",
  "white",
  "color-mix(in srgb, var(--sky) 26%, white)",
  "color-mix(in srgb, color-mix(in oklch, var(--sky) 42%, var(--accent)) 70%, white)",
  "color-mix(in srgb, var(--accent-2) 26%, var(--accent))",
].map(rgb);
export const TINTS = RGB.map((c) => `rgb(${c.join()})`);
export const [GOLDEN, ROSY, CREAMY, RUBY, AMBER, HEAT, SILVER, VIOLET, EMBER] = RGB.keys();

type Stop = [at: number, pale: number, strong: number];
/** A soft round light of one colour, painted once: `stops` are [where, how white, how strong]. */
const orb = ([r, g, b]: Rgb, stops: Stop[], side = 64) => {
  const pen = lasting(side);
  const light = pen.createRadialGradient(side / 2, side / 2, 0, side / 2, side / 2, side / 2);
  for (const [at, pale, a] of stops)
    light.addColorStop(at, `rgba(${[r, g, b].map((v) => round(v + (255 - v) * pale)).join()},${a})`);
  pen.fillStyle = light;
  pen.fillRect(0, 0, side, side);
  return pen.canvas;
};
export const STAR = RGB.map((c) =>
  orb(c, [
    [0, 1, 1],
    [0.09, 0.9, 1],
    [0.17, 0.5, 0.8],
    [0.28, 0.12, 0.4],
    [0.48, 0, 0.13],
    [0.74, 0, 0.03],
    [1, 0, 0],
  ]),
);
export const HAZE = RGB.map((c) =>
  orb(
    c,
    Array.from({ length: 9 }, (_, i): Stop => [i / 8, 0, i === 8 ? 0 : +(exp(-4.6 * (i / 8) ** 2) - 0.01).toFixed(3)]),
  ),
);
/** Smoke: clouds without an edge. */
const CLOUD = [0, 1, 2].map(() => {
  const pen = lasting(128);
  const blob = orb(
    [255, 255, 255],
    [
      [0, 0, 1],
      [0.35, 0, 0.62],
      [0.7, 0, 0.16],
      [1, 0, 0],
    ],
  );
  for (let i = 0; i < 46; i++) {
    const a = random() * 6.3;
    const far = 38 * random() ** 0.7;
    const r = 9 + 17 * random();
    pen.globalAlpha = 0.07 + 0.16 * random();
    pen.drawImage(blob, 64 + far * cos(a) - r, 64 + 0.8 * far * sin(a) - r, 2 * r, 2 * r);
  }
  return pen.canvas;
});
const GREY = mix("var(--cream)", 34, "color-mix(in srgb, var(--sky) 70%, var(--accent))");

/** What is to be painted next: `n` things of `wide` numbers each, `most` at the most. */
interface List {
  n: number;
  wide: number;
  most: number;
  all: Float32Array;
  lay?: { vao: WebGLVertexArrayObject; data: WebGLBuffer };
}
const listOf = (wide: number, most: number): List => ({ n: 0, wide, most, all: new Float32Array(wide * most) });
interface Program {
  p: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}
interface Layer {
  w: number;
  h: number;
  skin: WebGLTexture;
  book: WebGLFramebuffer;
}
interface Layers {
  full: Layer;
  soft: Layer;
  small: Layer[];
}
/** How a picture lies on its canvas. */
export type Lies = [scaleX: number, scaleY: number, moveX: number, moveY: number];

/**
 * What shines is added up like light on a film, by the graphics chip: thousands of sparks cost next to nothing there, and what is
 * very bright turns white and spreads into its surroundings, as in an eye.
 */
class Film {
  private canvas!: HTMLCanvasElement;
  private sets = new Map<string, Layers | null>();
  private marks = listOf(12, 16000);
  private airs = listOf(12, 400);
  private puffs = listOf(8, 160);
  private lamps: [strong: number, tint: number, x: number, y: number, reach: number][] = [];
  private gl: WebGL2RenderingContext | null = null;
  private kit!: Record<"mark" | "puff" | "down" | "up" | "develop", Program>;
  private none!: WebGLVertexArrayObject;
  private cloud!: WebGLTexture;
  private tints: number[][] = [];
  private grey: number[] = [];
  private tries = 0;

  constructor() {
    this.start();
  }
  /** A device that cannot do it shows the lights alone. */
  private start() {
    this.canvas = sheet(4);
    this.canvas.addEventListener("webglcontextlost", () => this.again(500));
    try {
      this.open();
    } catch {
      this.gl = null;
    }
  }
  /** The chip has started anew, or a phone took it from an app in the background. The old film would stay dark in Chrome, even when given back, so there is a new one. */
  private again(wait: number) {
    this.gl = null;
    this.sets.clear();
    if (this.tries++ > 8) return;
    setTimeout(() => {
      this.start();
      if (this.gl) document.dispatchEvent(new Event("contextrestored"));
      else this.again(wait * 2);
    }, wait);
  }
  private open() {
    const gl = this.canvas.getContext("webgl2", { antialias: false, depth: false });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return;
    const program = (vert: string, frag: string): Program => {
      const p = gl.createProgram();
      const at: Program["at"] = {};
      for (const [kind, code] of [
        [gl.VERTEX_SHADER, vert],
        [gl.FRAGMENT_SHADER, frag],
      ] as const) {
        const s = gl.createShader(kind)!;
        gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int;\n" + code);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "no program");
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) {
        const { name } = gl.getActiveUniform(p, i)!;
        at[name.replace("[0]", "")] = gl.getUniformLocation(p, name);
      }
      return { p, at };
    };
    const corner = "vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;";
    const place = "gl_Position = vec4(q.x / size.x * 2. - 1., 1. - q.y / size.y * 2., 0, 1);";
    const all =
      "out vec2 uv; void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0, 1); }";
    this.kit = {
      // A light that has moved from one point to another while the film was open; what is thinner than the film can show becomes weaker instead
      mark: program(
        `layout(location=0) in vec4 way; layout(location=1) in vec4 form; layout(location=2) in vec4 hue; uniform vec4 at; uniform vec2 size; uniform vec3 tints[9]; uniform float fine; out vec2 p; flat out float far; flat out vec2 wide, bright, turn; flat out vec3 c0, c1;
        void main() { ${corner} vec2 a = way.xy * at.xy + at.zw, b = way.zw * at.xy + at.zw, run = b - a; float len = length(run); vec2 dir = len > .01 ? run / len : vec2(1, 0), r = form.xy * abs(at.y), thin = min(r / fine, 1.);
          wide = max(r, fine); bright = form.zw * (len > wide.x ? thin : thin * thin); far = len * .5; float edge = max(wide.x, wide.y); p = vec2(corner.x * (far + edge), corner.y * edge); vec2 q = (a + b) * .5 + dir * p.x + vec2(-dir.y, dir.x) * p.y; turn = hue.zw; c0 = tints[int(hue.x)]; c1 = tints[int(hue.y)]; ${place} }`,
        `in vec2 p; flat in float far; flat in vec2 wide, bright, turn; flat in vec3 c0, c1; out vec4 o; void main() { float s = far > 0. ? clamp(p.x / far * .5 + .5, 0., 1.) : 0., d = length(vec2(max(0., abs(p.x) - far), p.y)) / mix(wide.x, wide.y, s); o = vec4(mix(c0, c1, mix(turn.x, turn.y, s)) * mix(bright.x, bright.y, s) * max(0., exp(-4.5 * d * d) - .0111), 0); }`,
      ),
      // Smoke: every point of it takes the light of the bursts around it
      puff: program(
        `layout(location=0) in vec4 spot; layout(location=1) in vec4 look; uniform vec4 at; uniform vec2 size; out vec2 uv, w; flat out float see; void main() { ${corner} float c = cos(spot.w), s = sin(spot.w); w = spot.xy + spot.z * vec2(corner.x * c - corner.y * s, corner.x * s + corner.y * c); uv = vec2((look.x + corner.x * .5 + .5) / 3., corner.y * .5 + .5); see = look.y; vec2 q = w * at.xy + at.zw; ${place} }`,
        `uniform sampler2D cloud; uniform vec4 lamps[6]; uniform vec3 glows[6]; uniform vec3 grey; in vec2 uv, w; flat in float see; out vec4 o; void main() { float d = texture(cloud, uv).a * see; vec3 c = grey; for (int i = 0; i < 6; i++) { vec2 v = (w - lamps[i].xy) / lamps[i].z; c += glows[i] * lamps[i].w / (1. + dot(v, v)); } o = vec4(c * d, d * .45); }`,
      ),
      down: program(
        all,
        `uniform sampler2D from; uniform vec2 px; in vec2 uv; out vec4 o; vec3 a(float x, float y) { return min(texture(from, uv + px * vec2(x, y)).rgb, 24.); } void main() { o = vec4((a(-1., -1.) + a(1., -1.) + a(-1., 1.) + a(1., 1.)) * .25, 1); }`,
      ),
      up: program(
        all,
        `uniform sampler2D from; uniform vec2 px; uniform float part; in vec2 uv; out vec4 o; vec3 a(float x, float y) { return texture(from, uv + px * vec2(x, y)).rgb; } void main() { o = vec4((a(0., 0.) * 4. + (a(1., 0.) + a(-1., 0.) + a(0., 1.) + a(0., -1.)) * 2. + a(1., 1.) + a(-1., 1.) + a(1., -1.) + a(-1., -1.)) * part / 16., 0); }`,
      ),
      develop: program(
        all,
        `uniform sampler2D full, wide, soft; uniform float more; in vec2 uv; out vec4 o; void main() { vec4 s = texture(soft, uv); vec3 c = texture(full, uv).rgb + more * texture(wide, uv).rgb + s.rgb; c = pow(1. - exp(-c), vec3(1. / 2.2)); float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; c = max(c + grain * step(.01, max(c.r, max(c.g, c.b))), 0.); o = vec4(c, max(s.a, max(c.r, max(c.g, c.b)))); }`,
      ),
    };
    const lay = (parts: number) => {
      const vao = gl.createVertexArray();
      const data = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, data);
      for (let i = 0; i < parts; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, parts * 16, i * 16);
        gl.vertexAttribDivisor(i, 1);
      }
      return { vao, data };
    };
    this.marks.lay = this.airs.lay = lay(3);
    this.puffs.lay = lay(2);
    this.none = gl.createVertexArray();
    const pen = lasting(384, 128);
    CLOUD.forEach((c, i) => pen.drawImage(c, i * 128, 0));
    this.cloud = this.skin(gl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen.canvas);
    const flat = (c: Rgb) => c.map((v) => (v / 255) ** 2.2);
    this.tints = RGB.map(flat);
    this.grey = flat(rgb(GREY));
    gl.useProgram(this.kit.mark.p);
    gl.uniform3fv(this.kit.mark.at.tints, this.tints.flat());
    this.gl = gl;
  }
  private skin(gl: WebGL2RenderingContext) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  /**
   * The films for one size of picture: the full one, one of half its size for what has no edges, and smaller and smaller ones for
   * what spreads. None where the device has no room for them.
   */
  private layers(gl: WebGL2RenderingContext, w: number, h: number) {
    const { sets } = this;
    const key = `${w} ${h}`;
    const known = sets.get(key);
    if (known !== undefined) return known;
    let room = true;
    const one = (n: number): Layer => {
      const t = { w: max(1, ceil(w / n)), h: max(1, ceil(h / n)), skin: this.skin(gl), book: gl.createFramebuffer() };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, t.w, t.h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.book);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.skin, 0);
      room &&= gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      return t;
    };
    const made = { full: one(1), soft: one(2), small: [2, 4, 8, 16, 32].map(one) };
    sets.set(key, made);
    if (sets.size > 7) this.drop([...sets.keys()][0]);
    if (room) return made;
    this.drop(key);
    sets.set(key, null);
    return null;
  }
  private drop(key: string) {
    const s = this.sets.get(key);
    this.sets.delete(key);
    if (!s) return;
    for (const t of [s.full, s.soft, ...s.small]) {
      this.gl?.deleteTexture(t.skin);
      this.gl?.deleteFramebuffer(t.book);
    }
  }
  /** After something large the film gets small again. */
  rest(w: number, h: number) {
    this.drop(`${w} ${h}`);
    this.canvas.width = this.canvas.height = 4;
  }
  /** A point of light, `m` of the way from one colour to the other. */
  light(t0: number, t1: number, m: number, a: number, x: number, y: number, r: number) {
    this.trail(t0, t1, m, m, x, y, x, y, r, r, a, a);
  }
  /** The way of a light: colour, width and strength change from its first point to its second. */
  trail(
    t0: number,
    t1: number,
    m0: number,
    m1: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    a0: number,
    a1: number,
    list = this.marks,
  ) {
    if ((a0 < 0.004 && a1 < 0.004) || list.n === list.most) return;
    const { all } = list;
    const i = 12 * list.n++;
    all[i] = x0;
    all[i + 1] = y0;
    all[i + 2] = x1;
    all[i + 3] = y1;
    all[i + 4] = r0;
    all[i + 5] = r1;
    all[i + 6] = a0;
    all[i + 7] = a1;
    all[i + 8] = t0;
    all[i + 9] = t1;
    all[i + 10] = m0;
    all[i + 11] = m1;
  }
  /** Light in the air, wide and weak. */
  air(tint: number, a: number, x: number, y: number, r: number) {
    if (a > 0.001) this.trail(tint, tint, 0, 0, x, y, x, y, r, r, max(a, 0.004), max(a, 0.004), this.airs);
  }
  puff(which: number, a: number, x: number, y: number, r: number, turn: number) {
    const list = this.puffs;
    if (a > 0.004 && list.n < list.most) list.all.set([x, y, r, turn, which, a, 0, 0], list.n++ * 8);
  }
  /** A light that shines on smoke, as far as `reach`. */
  lamp(tint: number, a: number, x: number, y: number, reach: number) {
    if (a > 0.01) this.lamps.push([a, tint, x, y, reach]);
  }
  /** Paints what was collected on a canvas of `w` by `h` pixels; `at` says how it lies there: [scale x, scale y, move x, move y]. */
  paint(pen: CanvasRenderingContext2D, w: number, h: number, at: Lies, how: GlobalCompositeOperation, spread = 1) {
    const { gl, kit, canvas, marks, airs, puffs, lamps } = this;
    const films = gl && w && h ? this.layers(gl, w, h) : null;
    if (gl && films) {
      if (canvas.width < w || canvas.height < h) {
        const a = max(canvas.width, w);
        const b = max(canvas.height, h);
        canvas.width = a;
        canvas.height = b;
      }
      const { full, soft, small } = films;
      const onto = (t: Layer) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.book);
        gl.viewport(0, 0, t.w, t.h);
      };
      const from = (t: Layer, unit = 0) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t.skin);
      };
      const draw = (list: List, { p, at: spots }: Program, fine = 1) => {
        if (!list.n || !list.lay) return;
        gl.useProgram(p);
        gl.uniform4f(spots.at, ...at);
        gl.uniform2f(spots.size, w, h);
        if (spots.fine) gl.uniform1f(spots.fine, fine);
        gl.bindVertexArray(list.lay.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, list.lay.data);
        gl.bufferData(gl.ARRAY_BUFFER, list.all.subarray(0, list.n * list.wide), gl.STREAM_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.n);
      };
      const whole = ({ p }: Program) => {
        gl.useProgram(p);
        gl.bindVertexArray(this.none);
      };
      const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.BLEND);
      onto(full);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE);
      draw(marks, kit.mark, 1.7);
      onto(soft);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (puffs.n) {
        lamps.sort((a, b) => b[0] - a[0]);
        const spots = new Float32Array(24).fill(1);
        const hues = new Float32Array(18);
        lamps.slice(0, 6).forEach(([a, tint, x, y, reach], i) => {
          spots.set([x, y, reach, a], i * 4);
          hues.set(this.tints[tint], i * 3);
        });
        const { p, at: s } = kit.puff;
        gl.useProgram(p);
        gl.uniform4fv(s.lamps, spots);
        gl.uniform3fv(s.glows, hues);
        gl.uniform3fv(
          s.grey,
          this.grey.map((v) => v * 0.16),
        );
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.cloud);
        gl.uniform1i(s.cloud, 0);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        draw(puffs, kit.puff);
      }
      gl.blendFunc(gl.ONE, gl.ONE);
      draw(airs, kit.mark, 1);
      gl.disable(gl.BLEND);
      whole(kit.down);
      gl.uniform1i(kit.down.at.from, 0);
      let last = full;
      for (const t of small) {
        onto(t);
        from(last);
        gl.uniform2f(kit.down.at.px, 1 / last.w, 1 / last.h);
        fill();
        last = t;
      }
      gl.enable(gl.BLEND);
      whole(kit.up);
      gl.uniform1i(kit.up.at.from, 0);
      for (let i = small.length - 1; i > 0; i--) {
        const t = small[i];
        onto(small[i - 1]);
        from(t);
        gl.uniform2f(kit.up.at.px, 1 / t.w, 1 / t.h);
        gl.uniform1f(kit.up.at.part, 0.8);
        fill();
      }
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      whole(kit.develop);
      const s = kit.develop.at;
      Object.entries({ full, wide: small[0], soft }).forEach(([name, t], i) => {
        from(t, i);
        gl.uniform1i(s[name], i);
      });
      gl.uniform1f(s.more, 0.16 * spread);
      fill();
      pen.save();
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = how;
      pen.imageSmoothingEnabled = false;
      pen.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
      pen.restore();
    } else this.plain(pen, at, how);
    marks.n = airs.n = puffs.n = lamps.length = 0;
  }
  /** Without such a chip: the lights alone. */
  private plain(pen: CanvasRenderingContext2D, [sx, sy, tx, ty]: Lies, how: GlobalCompositeOperation) {
    pen.save();
    if (how === "copy") {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
    }
    pen.setTransform(sx, 0, 0, sy, tx, ty);
    pen.globalCompositeOperation = "lighter";
    pen.lineCap = "butt";
    for (const { n, all } of [this.airs, this.marks])
      for (let i = 0; i < n * 12; i += 12) {
        const x0 = all[i];
        const y0 = all[i + 1];
        const x1 = all[i + 2];
        const y1 = all[i + 3];
        const r = all[i + 4];
        const a = max(all[i + 6], all[i + 7]);
        const tint = all[i + (all[i + 10] < 0.5 ? 8 : 9)];
        pen.globalAlpha = min(1, a ** 0.45 * 0.6);
        if (x0 === x1 && y0 === y1) pen.drawImage(r > 9 ? HAZE[tint] : STAR[tint], x0 - 2 * r, y0 - 2 * r, 4 * r, 4 * r);
        else {
          pen.strokeStyle = TINTS[tint];
          pen.lineWidth = r;
          pen.beginPath();
          pen.moveTo(x0, y0);
          pen.lineTo(x1, y1);
          pen.stroke();
        }
      }
    pen.restore();
  }
}
export const film = new Film();
