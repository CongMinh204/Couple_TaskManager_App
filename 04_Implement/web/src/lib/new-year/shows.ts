import { type Show } from "./fireworks";
import { AMBER, CREAMY, GOLDEN, ROSY, RUBY, SILVER, VIOLET } from "./light";

/**
 * What is fired over each of the `PLACES`. It opens with what only this place has; then single shells, near and far; at the end
 * many at once, one over the other; and then a while of smoke and silence.
 */
export const SHOWS: Show[] = [
  {
    long: 18,
    list: [
      [0, "fan", 30, 0, 205, GOLDEN, { lean: 0.34 }],
      [0.25, "fan", 204, 0, 205, RUBY, { lean: -0.34, back: true }],
      [1.6, "willow", 132, 0.5, 92, GOLDEN],
      [3.5, "peony", 46, 0.88, 42, ROSY],
      [4, "ball", 178, 0.98, 54, VIOLET],
      [5.7, "crackle", 86, 0.62, 60, CREAMY],
      [7.1, "heart", 158, 0.8, 42, ROSY],
      [8.5, "leaves", 66, 0.72, 52, AMBER],
      [9.9, "saturn", 166, 0.62, 48, CREAMY],
      [11.8, "ball", 58, 0.5, 62, GOLDEN],
      [12.2, "ball", 172, 0.78, 66, RUBY],
      [12.6, "fan", 118, 0, 200, GOLDEN, { n: 9, open: 1.3 }],
      [13, "cross", 36, 0.98, 42, ROSY],
      [13.5, "willow", 112, 0.9, 92, GOLDEN],
      [13.9, "strobe", 160, 0.44, 58, SILVER],
    ],
    still: [
      [136, 0.42, 82, "willow", GOLDEN],
      [48, 0.86, 46, "peony", ROSY],
      [172, 0.95, 46, "ball", RUBY],
    ],
  },
  {
    long: 17,
    list: [
      [0, "star", 147, 0.6, 58, GOLDEN],
      [2.6, "peony", 48, 0.75, 40, ROSY],
      [3.2, "ball", 192, 0.9, 42, VIOLET],
      [4.9, "strobe", 92, 0.8, 46, SILVER],
      [6.4, "cross", 150, 0.85, 48, GOLDEN],
      [8, "heart", 188, 0.7, 36, ROSY],
      [9.4, "leaves", 60, 0.8, 42, ROSY],
      [11.2, "star", 147, 0.6, 56, ROSY],
      [11.9, "ball", 50, 0.6, 46, GOLDEN],
      [12.3, "ball", 184, 0.8, 50, RUBY],
      [12.9, "willow", 112, 0.95, 72, GOLDEN],
    ],
    still: [
      [147, 0.6, 54, "star", GOLDEN],
      [48, 0.8, 38, "peony", ROSY],
    ],
  },
  {
    long: 18,
    list: [
      [0, "fan", 46, 0, 195, GOLDEN, { lean: 0.22, n: 5, open: 0.7 }],
      [0.2, "fan", 184, 0, 195, GOLDEN, { lean: -0.22, n: 5, open: 0.7, back: true }],
      [1.5, "ball", 112, 0.62, 94, GOLDEN],
      [3.6, "peony", 50, 0.86, 48, ROSY],
      [3.95, "peony", 176, 0.86, 48, RUBY],
      [5.7, "palm", 118, 0.68, 80, GOLDEN],
      [7.6, "crackle", 56, 0.76, 54, SILVER],
      [8.4, "crackle", 172, 0.7, 54, ROSY],
      [10, "saturn", 106, 0.92, 48, CREAMY],
      [11.9, "ball", 48, 0.52, 58, VIOLET],
      [12.3, "ball", 176, 0.56, 60, GOLDEN],
      [12.8, "ball", 112, 0.86, 78, RUBY],
      [13.3, "strobe", 60, 0.95, 50, SILVER],
      [13.7, "willow", 150, 0.96, 84, GOLDEN],
    ],
    still: [
      [112, 0.6, 80, "ball", GOLDEN],
      [46, 0.98, 44, "peony", ROSY],
      [180, 0.98, 44, "peony", RUBY],
    ],
  },
  {
    long: 18,
    list: [
      [1.4, "ball", 166, 0.84, 64, ROSY],
      [3.2, "palm", 70, 0.82, 72, GOLDEN],
      [5.2, "peony", 162, 0.62, 54, VIOLET],
      [6.4, "ball", 56, 0.94, 46, SILVER],
      [7.8, "crackle", 128, 0.84, 60, GOLDEN],
      [9.6, "fan", 112, 0, 215, GOLDEN, { n: 9, open: 1.5 }],
      [10.9, "willow", 108, 0.56, 94, GOLDEN],
      [12, "ball", 38, 0.84, 52, ROSY],
      [12.4, "ball", 186, 0.92, 56, RUBY],
      [12.9, "cross", 112, 0.98, 48, CREAMY],
      [13.4, "strobe", 150, 0.6, 62, SILVER],
    ],
    still: [
      [164, 0.75, 58, "ball", ROSY],
      [66, 0.86, 60, "palm", GOLDEN],
    ],
  },
  {
    long: 18,
    list: [
      [0, "lotus", 150, 0.36, 68, ROSY],
      [2.4, "leaves", 58, 0.82, 50, ROSY],
      [3.9, "willow", 80, 0.62, 78, GOLDEN],
      [5.9, "lotus", 90, 0.82, 54, VIOLET],
      [7.7, "heart", 174, 0.88, 42, ROSY],
      [9.1, "ball", 134, 0.76, 66, GOLDEN],
      [11.4, "lotus", 150, 0.4, 64, ROSY],
      [11.9, "ball", 48, 0.82, 52, CREAMY],
      [12.3, "ball", 190, 0.94, 50, RUBY],
      [12.9, "willow", 112, 0.94, 88, GOLDEN],
      [13.5, "strobe", 56, 0.5, 50, SILVER],
    ],
    still: [
      [150, 0.34, 62, "lotus", ROSY],
      [52, 0.92, 42, "peony", CREAMY],
    ],
  },
];
