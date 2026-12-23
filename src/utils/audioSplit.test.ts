import test from "node:test";
import assert from "node:assert/strict";
import {
  extractSpeechEnvelope,
  findSilenceSplitPoints,
  resolveSlideCutPoints,
  sampleSpeechEnergy,
  trimAudioSegmentBounds,
} from "./audioSplit";

test("findSilenceSplitPoints snaps slide boundaries cleanly to real spoken pauses", () => {
  const sampleRate = 8000;
  const totalSec = 12;
  const samples = new Float32Array(sampleRate * totalSec);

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
  assert.ok(cuts[1] >= 3.55 && cuts[1] <= 4.05, `cut1 was ${cuts[1]}`);
  assert.ok(cuts[2] >= 7.95 && cuts[2] <= 8.45, `cut2 was ${cuts[2]}`);
});

test("findSilenceSplitPoints handles single slide or empty audio safely", () => {
  const samples = new Float32Array(4000);
  assert.deepEqual(findSilenceSplitPoints(samples, 4000, [100]), [0, 1]);
  assert.deepEqual(findSilenceSplitPoints(new Float32Array(0), 4000, [50, 50]), [0, 0]);
});

test("resolveSlideCutPoints honors verified prebuilt cuts and falls back cleanly if invalid", () => {
  const sampleRate = 8000;
  const totalSec = 10;
  const samples = new Float32Array(sampleRate * totalSec).fill(0.3);

  const exact = resolveSlideCutPoints(samples, sampleRate, [50, 150, 80], [0, 2.25, 7.6, 10.1]);
  assert.deepEqual(exact, [0, 2.25, 7.6, 10]);

  // Wrong length falls back safely to findSilenceSplitPoints
  const fallback = resolveSlideCutPoints(samples, sampleRate, [50, 150, 80], [0, 5]);
  assert.equal(fallback.length, 4);
  assert.equal(fallback[0], 0);
  assert.equal(fallback[3], 10);
});

test("trimAudioSegmentBounds removes leading and trailing dead silence while preserving breath pad", () => {
  const sampleRate = 8000;
  const samples = new Float32Array(sampleRate * 6);
  // Active speech only from 1.2s to 4.1s inside a 0..6s slice
  for (let i = Math.floor(1.2 * sampleRate); i < Math.floor(4.1 * sampleRate); i++) {
    samples[i] = Math.sin(2 * Math.PI * 300 * (i / sampleRate)) * 0.7;
  }

  const trimmed = trimAudioSegmentBounds(samples, sampleRate, 0, 6, 0.045);
  assert.ok(trimmed.startSec >= 1.1 && trimmed.startSec <= 1.2, `start=${trimmed.startSec}`);
  assert.ok(trimmed.endSec >= 4.1 && trimmed.endSec <= 4.2, `end=${trimmed.endSec}`);
});

test("extractSpeechEnvelope detects active phrase windows and interpolates speech energy smoothly", () => {
  const sampleRate = 8000;
  const totalSec = 6;
  const samples = new Float32Array(sampleRate * totalSec);

  // Two distinct spoken phrases: 0.5s..2.2s and 3.4s..5.4s (stronger climax at ~4.4s)
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate;
    if (t >= 0.5 && t <= 2.2) {
      samples[i] = Math.sin(2 * Math.PI * 240 * t) * 0.45;
    } else if (t >= 3.4 && t <= 5.4) {
      samples[i] = Math.sin(2 * Math.PI * 260 * t) * 0.85;
    }
  }

  const profile = extractSpeechEnvelope(samples, sampleRate, 48);
  assert.equal(profile.envelope.length, 48);
  assert.ok(profile.phraseWindows.length >= 2, `Expected >=2 phrases, got ${profile.phraseWindows.length}`);
  assert.ok(profile.climaxProgress >= 0.5 && profile.climaxProgress <= 0.92);

  // Energy during silent middle gap (~2.8s -> progress 0.46) should be much lower than during phrase 2 (~4.4s -> progress 0.73)
  const gapEnergy = sampleSpeechEnergy(profile, 0.46);
  const phraseEnergy = sampleSpeechEnergy(profile, 0.73);
  assert.ok(phraseEnergy > gapEnergy + 0.4, `phrase=${phraseEnergy}, gap=${gapEnergy}`);

  // Null fallback stays safely within 0..1
  const fallback = sampleSpeechEnergy(null, 0.5);
  assert.ok(fallback >= 0 && fallback <= 1);
});
