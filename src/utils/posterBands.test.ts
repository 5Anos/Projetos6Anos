import test from "node:test";
import assert from "node:assert/strict";
import {
  buildBandsFromCuts,
  detectSmartHorizontalCuts,
} from "./posterBands";

test("detectSmartHorizontalCuts snaps cut boundaries to low-energy whitespace gutters instead of text bands", () => {
  const n = 200;
  const energies = new Float32Array(n).fill(80);

  // Carve three clear low-energy gutters at y=0.25, y=0.55, y=0.79
  for (const center of [0.25, 0.55, 0.79]) {
    const c = Math.round(center * n);
    for (let y = c - 4; y <= c + 4; y++) {
      energies[y] = 2;
    }
  }

  const cuts3 = detectSmartHorizontalCuts(energies, 3);
  assert.equal(cuts3.length, 4);
  assert.equal(cuts3[0], 0);
  assert.equal(cuts3[3], 1);
  assert.ok(Math.abs(cuts3[1] - 0.25) <= 0.03, `cuts3[1]=${cuts3[1]}`);
  assert.ok(Math.abs(cuts3[2] - 0.79) <= 0.03, `cuts3[2]=${cuts3[2]}`);

  const cuts = detectSmartHorizontalCuts(energies, 4);
  assert.equal(cuts.length, 5);
  assert.equal(cuts[0], 0);
  assert.equal(cuts[4], 1);
  assert.ok(Math.abs(cuts[1] - 0.25) <= 0.03, `cut1=${cuts[1]}`);
  assert.ok(Math.abs(cuts[2] - 0.55) <= 0.03, `cut2=${cuts[2]}`);
  assert.ok(Math.abs(cuts[3] - 0.79) <= 0.03, `cut3=${cuts[3]}`);
});

test("buildBandsFromCuts produces contiguous 4-act choreographed zones with staggered entrances and living motion", () => {
  const cuts = [0, 0.26, 0.53, 0.78, 1];
  const bands = buildBandsFromCuts(cuts, 2);

  assert.equal(bands.length, 4);
  assert.equal(bands[0].y, 0);
  assert.equal(bands[0].motion, "drop");

  for (let i = 0; i < bands.length; i++) {
    assert.ok(bands[i].h > 0.1);
    assert.ok(bands[i].enterEnd > bands[i].enterStart);
    assert.notEqual(bands[i].liveMotion, "none");
    if (i > 0) {
      assert.ok(
        bands[i].enterStart > bands[i - 1].enterStart,
        "Bands must stagger sequentially"
      );
    }
  }
});
