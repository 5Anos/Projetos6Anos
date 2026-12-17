import test from "node:test";
import assert from "node:assert/strict";
import { findSilenceSplitPoints } from "./audioSplit";

test("findSilenceSplitPoints snaps slide boundaries cleanly to real spoken pauses", () => {
  const sampleRate = 8000;
  const totalSec = 12;
  const samples = new Float32Array(sampleRate * totalSec);

  // Fill with synthetic speech energy except two clear pauses at ~3.8s and ~8.2s
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate;
    const inPause1 = t >= 3.6 && t <= 4.0;
    const inPause2 = t >= 8.0 && t <= 8.4;
    samples[i] = inPause1 || inPause2 ? 0 : Math.sin(2 * Math.PI * 220 * t) * 0.6;
  }

  const cuts = findSilenceSplitPoints(samples, sampleRate, [100, 100, 100]);
  assert.equal(cuts.length, 4);
  assert.equal(cuts[0], 0);
  assert.equal(cuts[3], totalSec);
  // Expect cuts inside the actual silence pauses
  assert.ok(cuts[1] >= 3.55 && cuts[1] <= 4.05, `cut1 was ${cuts[1]}`);
  assert.ok(cuts[2] >= 7.95 && cuts[2] <= 8.45, `cut2 was ${cuts[2]}`);
});

test("findSilenceSplitPoints handles single slide or empty audio safely", () => {
  const samples = new Float32Array(4000);
  assert.deepEqual(findSilenceSplitPoints(samples, 4000, [100]), [0, 1]);
  assert.deepEqual(findSilenceSplitPoints(new Float32Array(0), 4000, [50, 50]), [0, 0]);
});
