import test from "node:test";
import assert from "node:assert/strict";
import {
  CLASS_COLLECTIONS,
  getClassCollection,
  parseClassId,
  VIDEO_SLIDES,
} from "../data/videoSlides";
import {
  buildSequenceSubtitleCues,
  computeGenericSlideMotion,
  computeSequenceLayout,
  estimateDefaultSlideDurations,
  getSequenceFrameState,
  SLIDE_TRANSITION_DURATION,
} from "./multiSlideTimeline";

test("CLASS_COLLECTIONS exposes Turma 6.º A (11), 6.º B (9), 6.º D (13), 6.º E (8), and 6.º F (9) with 50 unique slide ids", () => {
  assert.equal(CLASS_COLLECTIONS.length, 5);
  assert.deepEqual(
    CLASS_COLLECTIONS.map((c) => [c.id, c.slides.length]),
    [
      ["6A", 11],
      ["6B", 9],
      ["6D", 13],
      ["6E", 8],
      ["6F", 9],
    ]
  );

  const allSlides = CLASS_COLLECTIONS.flatMap((c) => c.slides);
  assert.equal(allSlides.length, 50);
  const ids = new Set(allSlides.map((s) => s.id));
  assert.equal(ids.size, 50);

  for (const slide of allSlides) {
    assert.ok(slide.imageUrl.startsWith("/assets/aistudio/"));
    assert.ok(slide.ptNarration.trim().length > 35);
    if (slide.animationMode === "kinetic") {
      const last = slide.cameraKeyframes?.[slide.cameraKeyframes.length - 1];
      assert.equal(last?.scale, 1);
      assert.equal(last?.offsetX, 0);
      assert.equal(last?.offsetY, 0);
    }
  }
});

test("parseClassId and getClassCollection resolve valid and fallback class ids cleanly", () => {
  assert.equal(parseClassId("6A"), "6A");
  assert.equal(parseClassId("6b"), "6B");
  assert.equal(parseClassId("6.º D"), "6D");
  assert.equal(parseClassId("6e"), "6E");
  assert.equal(parseClassId("6f"), "6F");
  assert.equal(parseClassId("unknown"), "6A");
  assert.equal(getClassCollection("6B").label, "Turma 6.º B");
  assert.equal(getClassCollection("6D").exportFileName, "trabalhos-6D-reciclagem-pt.webm");
  assert.equal(getClassCollection("6E").exportFileName, "trabalhos-6E-reciclagem-pt.webm");
  assert.equal(getClassCollection("6F").exportFileName, "trabalhos-6F-reciclagem-pt.webm");
});

test("computeSequenceLayout builds contiguous segments for every class collection", () => {
  for (const collection of CLASS_COLLECTIONS) {
    const durations = estimateDefaultSlideDurations(collection.slides);
    const layout = computeSequenceLayout(durations, collection.slides);

    assert.equal(layout.segments.length, collection.slides.length);
    assert.ok(layout.totalDuration > collection.slides.length * 4.5);

    for (let i = 0; i < layout.segments.length; i++) {
      const seg = layout.segments[i];
      assert.equal(seg.slideIndex, i);
      assert.ok(seg.endTime > seg.startTime);
      assert.ok(seg.voiceStartTime >= seg.startTime);
      assert.ok(seg.voiceStartTime < seg.endTime);
      if (i > 0) {
        assert.equal(seg.startTime, layout.segments[i - 1].endTime);
      }
    }
  }
});

test("getSequenceFrameState activates cross-slide transition at slide boundaries", () => {
  const slides6D = getClassCollection("6D").slides;
  const durations = slides6D.map(() => 6);
  const layout = computeSequenceLayout(durations, slides6D);

  const s1Start = getSequenceFrameState(layout, 0);
  assert.equal(s1Start.slideIndex, 0);
  assert.equal(s1Start.previousSlideIndex, null);
  assert.equal(s1Start.transitionProgress, 1);

  const s2MidTransition = getSequenceFrameState(
    layout,
    6 + SLIDE_TRANSITION_DURATION * 0.5
  );
  assert.equal(s2MidTransition.slideIndex, 1);
  assert.equal(s2MidTransition.previousSlideIndex, 0);
  assert.ok(
    s2MidTransition.transitionProgress > 0.2 &&
      s2MidTransition.transitionProgress < 0.8
  );

  const s2Settled = getSequenceFrameState(layout, 7.5);
  assert.equal(s2Settled.slideIndex, 1);
  assert.equal(s2Settled.previousSlideIndex, null);
  assert.equal(s2Settled.transitionProgress, 1);

  const endState = getSequenceFrameState(layout, layout.totalDuration);
  assert.equal(endState.slideIndex, slides6D.length - 1);
  assert.equal(endState.localProgress, 1);
});

test("buildSequenceSubtitleCues covers all slides chronologically without overlap", () => {
  const durations = VIDEO_SLIDES.map(() => 6.5);
  const layout = computeSequenceLayout(durations, VIDEO_SLIDES);
  const cues = buildSequenceSubtitleCues(layout, VIDEO_SLIDES);

  assert.ok(cues.length >= VIDEO_SLIDES.length);
  for (let i = 0; i < cues.length; i++) {
    assert.ok(cues[i].endTime > cues[i].startTime);
    if (i > 0) {
      assert.ok(cues[i].startTime >= cues[i - 1].endTime - 0.001);
    }
  }
});

test("computeGenericSlideMotion animates zoned and kinetic posters cleanly and settles at t=duration", () => {
  const zonedSlide = getClassCollection("6A").slides[1];
  const early = computeGenericSlideMotion(zonedSlide, 0.2, 6, false);
  const settled = computeGenericSlideMotion(zonedSlide, 6, 6, false);
  assert.equal(early.zoneStates.length, zonedSlide.zones?.length);
  assert.ok(
    settled.zoneStates.every((z) => z.opacity === 1 && Math.abs(z.ty) < 0.001)
  );

  const kineticSlide = getClassCollection("6B").slides[3];
  const kMid = computeGenericSlideMotion(kineticSlide, 3, 6, false);
  const kReduced = computeGenericSlideMotion(kineticSlide, 3, 6, true);
  assert.ok(kMid.cameraScale >= 1);
  assert.equal(kReduced.cameraScale, 1);
  assert.equal(kReduced.leaves.length, 0);
});
