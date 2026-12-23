import { describe, expect, it } from "vitest";
import { cropSquare, dragCrop, WHOLE } from "./crop";

const wide = { width: 800, height: 400 };

describe("crop of a photo", () => {
  it("starts with the middle of the photo, as large as fits", () => {
    expect(cropSquare(wide, WHOLE)).toEqual({ left: 200, top: 0, side: 400 });
  });

  it("gets smaller around the same centre", () => {
    expect(cropSquare(wide, { ...WHOLE, zoom: 2 })).toEqual({ left: 300, top: 100, side: 200 });
  });

  it("stays inside the photo", () => {
    expect(cropSquare(wide, { x: 1, y: 0, zoom: 2 })).toEqual({ left: 600, top: 0, side: 200 });
  });

  it("follows the finger: dragging to the right shows what is on the left", () => {
    // 200 px on the screen are the 400 px of the square.
    const dragged = dragCrop(wide, WHOLE, 50, 30, 200);
    expect(cropSquare(wide, dragged)).toEqual({ left: 100, top: 0, side: 400 });
  });

  it("turns back at once after it was dragged beyond the edge", () => {
    const beyond = dragCrop(wide, WHOLE, 1000, 0, 200);
    expect(cropSquare(wide, beyond).left).toBe(0);
    expect(cropSquare(wide, dragCrop(wide, beyond, -50, 0, 200)).left).toBe(100);
  });
});
