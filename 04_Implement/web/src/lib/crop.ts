/** The part of a photo that shows in the circle: its centre as parts of the sides (0 to 1), and how much larger it is. */
export interface Crop {
  x: number;
  y: number;
  /** 1 shows the whole shorter side. */
  zoom: number;
}

export const WHOLE: Crop = { x: 0.5, y: 0.5, zoom: 1 };

interface Size {
  width: number;
  height: number;
}

const within = (start: number, side: number, length: number) => Math.min(Math.max(start, 0), length - side);

/** The square around the circle in pixels of the photo. It never goes beyond the photo. */
export function cropSquare({ width, height }: Size, { x, y, zoom }: Crop) {
  const side = Math.min(width, height) / zoom;
  return { left: within(x * width - side / 2, side, width), top: within(y * height - side / 2, side, height), side };
}

/** The photo was dragged by (dx, dy) while the circle is `shown` wide on the screen. */
export function dragCrop(photo: Size, crop: Crop, dx: number, dy: number, shown: number): Crop {
  const { left, top, side } = cropSquare(photo, crop);
  const pixel = side / shown;
  const middle = side / 2;
  return {
    zoom: crop.zoom,
    // From where it really is: beyond an edge it would have to be dragged all the way back.
    x: (within(left - dx * pixel, side, photo.width) + middle) / photo.width,
    y: (within(top - dy * pixel, side, photo.height) + middle) / photo.height,
  };
}
