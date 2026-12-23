import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSubtitleCues,
  clamp01,
  computePosterTransforms,
  cubicBezierPoint,
  easeAnticipateOvershoot,
  easeInOutQuart,
  easeOutCubic,
  easeOutQuint,
  estimateScriptDuration,
  formatTimecode,
  getActAtProgress,
  getActiveSubtitle,
  getMotionIntensityFactor,
  springDamp,
} from "./animationTimeline";
import { SCRIPT_PRESETS } from "../data/presets";

test("clamp01, cinema easing curves, Bezier trajectories, and springDamp stay well-behaved", () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(1.5), 1);
  assert.equal(clamp01(Number.NaN), 0);
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutQuint(0), 0);
  assert.equal(easeOutQuint(1), 1);
  assert.equal(easeInOutQuart(0), 0);
  assert.equal(easeInOutQuart(1), 1);

  // Anticipation curve pulls back slightly near start, overshoots gracefully, settles at 1
  assert.equal(easeAnticipateOvershoot(0), 0);
  assert.ok(easeAnticipateOvershoot(0.07) < 0, "Should pull back during anticipation");
  assert.equal(easeAnticipateOvershoot(1), 1);

  const pStart = cubicBezierPoint({ x: 0, y: 0 }, { x: 20, y: -50 }, { x: 80, y: -50 }, { x: 100, y: 0 }, 0);
  const pMid = cubicBezierPoint({ x: 0, y: 0 }, { x: 20, y: -50 }, { x: 80, y: -50 }, { x: 100, y: 0 }, 0.5);
  const pEnd = cubicBezierPoint({ x: 0, y: 0 }, { x: 20, y: -50 }, { x: 80, y: -50 }, { x: 100, y: 0 }, 1);
  assert.deepEqual(pStart, { x: 0, y: 0 });
  assert.ok(pMid.y < -20);
  assert.deepEqual(pEnd, { x: 100, y: 0 });

  assert.equal(springDamp(0), 0);
  assert.equal(springDamp(1), 0);
  assert.ok(Math.abs(springDamp(0.1)) > 0);

  assert.ok(getMotionIntensityFactor("suave") < getMotionIntensityFactor("equilibrada"));
  assert.ok(getMotionIntensityFactor("equilibrada") < getMotionIntensityFactor("cinematografica"));
});

test("estimateScriptDuration scales realistically for PT-PT scripts", () => {
  const shortDur = estimateScriptDuration(SCRIPT_PRESETS[1].text);
  const fullDur = estimateScriptDuration(SCRIPT_PRESETS[0].text);
  assert.ok(shortDur >= 5.5 && shortDur <= 12);
  assert.ok(fullDur > shortDur);
});

test("buildSubtitleCues covers the full script in contiguous chronological order", () => {
  const cues = buildSubtitleCues(SCRIPT_PRESETS[0].text, 10.0);
  assert.ok(cues.length >= 3);
  assert.equal(cues[0].text, "Atenção!");
  assert.equal(cues[cues.length - 1].endTime, 10.0);

  for (let i = 1; i < cues.length; i++) {
    assert.ok(
      Math.abs(cues[i].startTime - cues[i - 1].endTime) < 1e-6,
      "Cues should be contiguous"
    );
  }

  const midCue = getActiveSubtitle(cues, 5.0);
  assert.ok(midCue !== null && midCue.text.length > 0);
});

test("getActAtProgress maps progress to the four animation acts", () => {
  assert.equal(getActAtProgress(0.05).id, "alerta");
  assert.equal(getActAtProgress(0.3).id, "mensagem");
  assert.equal(getActAtProgress(0.65).id, "ecopontos");
  assert.equal(getActAtProgress(0.95).id, "fecho");
});

test("computePosterTransforms reveals layers sequentially and settles faithfully at end", () => {
  const duration = 10;

  const start = computePosterTransforms(0, duration, false);
  assert.equal(start.megaphone.opacity, 0);
  assert.equal(start.line1.opacity, 0);
  assert.equal(start.bins.opacity, 0);

  const act1 = computePosterTransforms(1.4, duration, false);
  assert.ok(act1.megaphone.opacity > 0.8);
  assert.ok(act1.megaphoneWaves.length > 0);
  assert.equal(act1.bins.opacity, 0);

  const act3 = computePosterTransforms(6.7, duration, false);
  assert.ok(act3.girl.opacity > 0.9);
  assert.ok(act3.bins.opacity > 0.9);
  assert.ok(act3.binHighlights[0] > 0 || act3.binHighlights[1] > 0);

  const end = computePosterTransforms(duration, duration, false);
  assert.equal(end.cardOpacity, 1);
  assert.equal(end.cardScale, 1);
  assert.equal(end.atencao.opacity, 1);
  assert.equal(end.line1.opacity, 1);
  assert.equal(end.line2.opacity, 1);
  assert.equal(end.line3.opacity, 1);
  assert.equal(end.girl.opacity, 1);
  assert.equal(end.bins.opacity, 1);
  assert.ok(Math.abs(end.bins.ty) < 1e-5);
  assert.ok(Math.abs(end.girl.rotation) < 1e-5);
});

test("computePosterTransforms honors reduced motion immediately", () => {
  const frame = computePosterTransforms(1.2, 10, true);
  assert.equal(frame.atencao.opacity, 1);
  assert.equal(frame.bins.opacity, 1);
  assert.equal(frame.megaphoneWaves.length, 0);
  assert.equal(frame.leaves.length, 0);
});

test("formatTimecode pads minutes and seconds", () => {
  assert.equal(formatTimecode(0), "00:00");
  assert.equal(formatTimecode(9.7), "00:09");
  assert.equal(formatTimecode(65), "01:05");
});
