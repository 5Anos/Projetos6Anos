import test from "node:test";
import assert from "node:assert/strict";
import {
  floodFillBackgroundToAlpha,
  rgbDistance,
  type RgbColor,
} from "./posterSprites";

function createRgbaGrid(
  width: number,
  height: number,
  fill: [number, number, number, number]
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    buf[i * 4] = fill[0];
    buf[i * 4 + 1] = fill[1];
    buf[i * 4 + 2] = fill[2];
    buf[i * 4 + 3] = fill[3];
  }
  return buf;
}

function setPixel(
  buf: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  rgba: [number, number, number, number]
) {
  const idx = (y * width + x) * 4;
  buf[idx] = rgba[0];
  buf[idx + 1] = rgba[1];
  buf[idx + 2] = rgba[2];
  buf[idx + 3] = rgba[3];
}

function getAlpha(buf: Uint8ClampedArray, width: number, x: number, y: number): number {
  return buf[(y * width + x) * 4 + 3];
}

test("rgbDistance calculates Euclidean distance accurately", () => {
  assert.equal(rgbDistance([0, 0, 0], [0, 0, 0]), 0);
  assert.equal(rgbDistance([255, 0, 0], [255, 3, 4]), 5);
});

test("floodFillBackgroundToAlpha clears exterior white while preserving enclosed white icons", () => {
  // 7x7 image: white background, green 5x5 square (1..5, 1..5), white pixel at center (3,3)
  const w = 7;
  const h = 7;
  const buf = createRgbaGrid(w, h, [255, 255, 255, 255]);

  for (let y = 1; y <= 5; y++) {
    for (let x = 1; x <= 5; x++) {
      setPixel(buf, w, x, y, [80, 175, 45, 255]);
    }
  }
  // Enclosed white recycling symbol pixel inside the green bin
  setPixel(buf, w, 3, 3, [255, 255, 255, 255]);

  floodFillBackgroundToAlpha(buf, w, h, {
    whiteThreshold: 235,
    featherEdges: false,
  });

  // Exterior corner must become transparent
  assert.equal(getAlpha(buf, w, 0, 0), 0);
  assert.equal(getAlpha(buf, w, 6, 6), 0);
  // Green bin border stays opaque
  assert.equal(getAlpha(buf, w, 1, 1), 255);
  // Enclosed white symbol inside the bin stays opaque
  assert.equal(getAlpha(buf, w, 3, 3), 255);
});

test("floodFillBackgroundToAlpha removes matching column gradient along bottom border", () => {
  const w = 5;
  const h = 5;
  const colColors: RgbColor[] = [
    [20, 185, 200],
    [40, 190, 185],
    [60, 195, 170],
    [80, 200, 155],
    [100, 205, 140],
  ];
  const buf = createRgbaGrid(w, h, [255, 255, 255, 255]);
  // Bottom row mimics cyan-teal poster gradient
  for (let x = 0; x < w; x++) {
    setPixel(buf, w, x, 4, [colColors[x][0], colColors[x][1], colColors[x][2], 255]);
  }
  // Blue bin pixels in middle
  setPixel(buf, w, 2, 2, [55, 130, 230, 255]);
  setPixel(buf, w, 2, 3, [55, 130, 230, 255]);

  floodFillBackgroundToAlpha(buf, w, h, {
    columnBgColors: colColors,
    bgColorTolerance: 35,
    featherEdges: false,
  });

  assert.equal(getAlpha(buf, w, 0, 4), 0);
  assert.equal(getAlpha(buf, w, 4, 4), 0);
  assert.equal(getAlpha(buf, w, 2, 2), 255);
  assert.equal(getAlpha(buf, w, 2, 3), 255);
});
