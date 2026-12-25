import { isStill } from "./motion";
import { between, drawCrystal, sharpness } from "./snow";

const { sin, cos, PI, max } = Math;

let running = false;

function drawStar(pen: CanvasRenderingContext2D, color: string, r: number) {
  pen.fillStyle = color;
  pen.beginPath();
  for (let k = 0; k < 10; k++) {
    const reach = k % 2 ? r * 0.45 : r;
    pen.lineTo(reach * sin((k * PI) / 5), -reach * cos((k * PI) / 5));
  }
  pen.fill();
}

/** All is done: snow and gold stars pour over the whole screen. It ends by itself after some four seconds. */
export function snowParty() {
  if (running || isStill()) return;
  running = true;
  const canvas = document.createElement("canvas");
  canvas.ariaHidden = "true";
  canvas.style.cssText = "position:fixed;inset:0;z-index:50;width:100%;height:100%;pointer-events:none";
  document.body.append(canvas);
  const [width, height, scale] = [canvas.clientWidth, canvas.clientHeight, sharpness()];
  canvas.width = width * scale;
  canvas.height = height * scale;
  const pen = canvas.getContext("2d")!;

  const [ink, gold, accent] = ["color-mix(in srgb, var(--ink) 60%, var(--paper))", "var(--accent-2)", "var(--accent)"].map((color) => {
    canvas.style.color = color;
    return getComputedStyle(canvas).color;
  });
  const bits = Array.from({ length: Math.round(width / 7) }, (_, n) => {
    const star = n % 4 === 0;
    return {
      x: between([0, width]),
      y: between([-0.6 * height, -10]),
      r: star ? between([5, 9]) : Math.round(between([6, 12])),
      star,
      color: star ? gold : n % 8 === 1 ? accent : ink,
      speed: between([330, 520]),
      phase: between([0, 2 * PI]),
      turn: between([0, 2 * PI]),
      spin: between([-2, 2]),
    };
  });

  const began = performance.now();
  let last = began;
  function draw(now: number) {
    const seconds = max(0, now - last) / 1000;
    const time = (now - began) / 1000;
    last = now;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, width, height);
    let left = false;
    for (const bit of bits) {
      bit.y += bit.speed * seconds;
      bit.x += 34 * cos(2 * time + bit.phase) * seconds;
      bit.turn += bit.spin * seconds;
      if (bit.y > height + 20) continue;
      left = true;
      if (bit.y < -20) continue;
      pen.setTransform(scale, 0, 0, scale, bit.x * scale, bit.y * scale);
      pen.rotate(bit.turn);
      if (bit.star) drawStar(pen, bit.color, bit.r);
      else drawCrystal(pen, bit.color, bit.r);
    }
    if (left) return void requestAnimationFrame(draw);
    canvas.remove();
    running = false;
  }
  requestAnimationFrame(draw);
}
