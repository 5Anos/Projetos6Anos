import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ALL_TRANSITION_TYPES,
  CLASS_COLLECTIONS,
  getClassCollection,
  parseClassId,
  validateAuthorizedNarration,
  VIDEO_SLIDES,
} from "../data/videoSlides";
import {
  buildSequenceSubtitleCues,
  computeGenericSlideMotion,
  computeSequenceLayout,
  computeSlideDurationForVoice,
  computeZonesChoreography,
  estimateDefaultSlideDurations,
  getSequenceFrameState,
  SLIDE_TAIL_BREATH,
  SLIDE_TRANSITION_DURATION,
} from "./multiSlideTimeline";
import { buildBandsFromCuts } from "./posterBands";

test("CLASS_COLLECTIONS exposes Turma 6.º A (11), 6.º B (9), 6.º D (13), 6.º E (8), and 6.º F (9) with 50 unique posters and valid assets on disk", () => {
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

  for (const col of CLASS_COLLECTIONS) {
    const audioPath = path.join("public", col.prebuiltAudioUrl.replace(/^\//, ""));
    assert.ok(fs.existsSync(audioPath), `Missing prebuilt audio: ${audioPath}`);
    assert.ok(fs.statSync(audioPath).size > 100_000, `Audio too small: ${audioPath}`);
  }

  for (const slide of allSlides) {
    assert.ok(slide.imageUrl.startsWith("/assets/aistudio/"));
    const imgPath = path.join("public", slide.imageUrl.replace(/^\//, ""));
    assert.ok(fs.existsSync(imgPath), `Missing poster image: ${imgPath}`);
    assert.ok(slide.authorizedLines.length > 0, `Slide ${slide.id} missing authorizedLines`);
    assert.ok(slide.ptNarration.trim().length > 10, `Slide ${slide.id} narration empty`);
    if (slide.animationMode === "kinetic") {
      const last = slide.cameraKeyframes?.[slide.cameraKeyframes.length - 1];
      assert.equal(last?.scale, 1);
      assert.equal(last?.offsetX, 0);
      assert.equal(last?.offsetY, 0);
    }
  }
});

test("RULE #1 AUDIT: every single slide across all 50 posters uses EXCLUSIVELY authorized poster text with zero invented words", () => {
  const forbiddenFillers = [
    "parabéns",
    "sabias que",
    "olá",
    "sexto f",
    "sexto a",
    "sexto e",
    "obrigada a todos",
  ];

  for (const col of CLASS_COLLECTIONS) {
    const layout = computeSequenceLayout(
      estimateDefaultSlideDurations(col.slides),
      col.slides
    );
    const cues = buildSequenceSubtitleCues(layout, col.slides);

    for (const slide of col.slides) {
      const result = validateAuthorizedNarration(slide);
      assert.equal(
        result.valid,
        true,
        `Slide ${slide.id} contains unauthorized invented words: ${result.unauthorizedWords.join(", ")}`
      );

      const lower = slide.ptNarration.toLowerCase();
      for (const filler of forbiddenFillers) {
        if (!slide.authorizedLines.join(" ").toLowerCase().includes(filler)) {
          assert.equal(
            lower.includes(filler),
            false,
            `Slide ${slide.id} contains forbidden filler "${filler}"`
          );
        }
      }
    }

    // Verify subtitle cues never introduce any word outside class authorizedLines
    const classAuthorized = col.slides.flatMap((s) => s.authorizedLines);
    const subtitleCheck = validateAuthorizedNarration({
      authorizedLines: classAuthorized,
      ptNarration: cues.map((c) => c.text).join(" "),
    });
    assert.equal(
      subtitleCheck.valid,
      true,
      `Class ${col.id} subtitles contain unauthorized words: ${subtitleCheck.unauthorizedWords.join(", ")}`
    );
  }
});

test("All 8 cinema transition families are used and never repeat across consecutive slides", () => {
  const usedTransitions = new Set<string>();

  for (const col of CLASS_COLLECTIONS) {
    const layout = computeSequenceLayout(
      estimateDefaultSlideDurations(col.slides),
      col.slides
    );

    for (let i = 0; i < layout.segments.length; i++) {
      const t = layout.segments[i].transitionType;
      usedTransitions.add(t);
      if (i > 0) {
        assert.notEqual(
          t,
          layout.segments[i - 1].transitionType,
          `Class ${col.id} repeated transition "${t}" between slides ${i} and ${i + 1}`
        );
      }
    }
  }

  for (const family of ALL_TRANSITION_TYPES) {
    assert.ok(
      usedTransitions.has(family),
      `Transition family "${family}" is not exercised in the catalog`
    );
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

test("getSequenceFrameState activates cross-slide transition with transitionType at boundaries", () => {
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
  assert.equal(s2MidTransition.transitionType, layout.segments[1].transitionType);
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

test("computeGenericSlideMotion scales cleanly by intensity, reacts to speech profile, and settles at t=duration", () => {
  const zonedSlide = getClassCollection("6A").slides[1];
  const early = computeGenericSlideMotion(zonedSlide, 0.2, 6, false);
  const settled = computeGenericSlideMotion(zonedSlide, 6, 6, false);
  assert.equal(early.zoneStates.length, zonedSlide.zones?.length);
  assert.ok(
    settled.zoneStates.every((z) => z.opacity === 1 && Math.abs(z.ty) < 0.001)
  );

  const kineticSlide = getClassCollection("6B").slides[3];
  const soft = computeGenericSlideMotion(kineticSlide, 2.2, 6, false, {
    intensity: "suave",
  });
  const cinema = computeGenericSlideMotion(kineticSlide, 2.2, 6, false, {
    intensity: "cinematografica",
  });
  assert.ok(
    cinema.cameraScale >= soft.cameraScale,
    "Cinema intensity should produce wider framing motion than Suave"
  );
  assert.ok(cinema.hierarchy.ambient > 0 && cinema.hierarchy.narrative > 0);

  const kReduced = computeGenericSlideMotion(kineticSlide, 3, 6, true);
  assert.equal(kReduced.cameraScale, 1);
  assert.equal(kReduced.leaves.length, 0);
});

test("FULL-POSTER VISIBILITY: camera zoom and pan never crop student posters across all 50 slides and intensities", () => {
  const intensities = ["suave", "equilibrada", "cinematografica"] as const;
  const samples = [0, 0.15, 0.35, 0.5, 0.72, 0.9, 1.0];

  for (const collection of CLASS_COLLECTIONS) {
    for (const slide of collection.slides) {
      for (const intensity of intensities) {
        for (const p of samples) {
          const m = computeGenericSlideMotion(slide, p * 6, 6, false, {
            intensity,
          });
          assert.ok(
            m.cameraScale <= 1.055,
            `${slide.id} (${intensity} @ ${p}) cameraScale=${m.cameraScale} exceeds safe full-poster bound`
          );
          assert.ok(
            Math.abs(m.cameraOffsetX) <= 0.02,
            `${slide.id} (${intensity} @ ${p}) cameraOffsetX=${m.cameraOffsetX} exceeds safe pan bound`
          );
          assert.ok(
            Math.abs(m.cameraOffsetY) <= 0.02,
            `${slide.id} (${intensity} @ ${p}) cameraOffsetY=${m.cameraOffsetY} exceeds safe pan bound`
          );
        }
      }
    }
  }
});

test("VOICE-SLIDE SYNC: every class has exact prebuilt cuts and no slide transitions before its voice clip finishes", () => {
  for (const col of CLASS_COLLECTIONS) {
    assert.ok(
      Array.isArray(col.prebuiltAudioCuts),
      `Class ${col.id} missing prebuiltAudioCuts`
    );
    const cuts = col.prebuiltAudioCuts!;
    assert.equal(
      cuts.length,
      col.slides.length + 1,
      `Class ${col.id} cuts length mismatch`
    );
    assert.equal(cuts[0], 0);

    const clipDurations: number[] = [];
    for (let i = 0; i < col.slides.length; i++) {
      const clipDur = cuts[i + 1] - cuts[i];
      assert.ok(
        clipDur >= 2.5,
        `${col.id} slide #${i + 1} (${col.slides[i].id}) has suspiciously short clipDur=${clipDur}`
      );
      clipDurations.push(clipDur);
    }

    const slideDurs = clipDurations.map((d, idx) =>
      computeSlideDurationForVoice(d, idx)
    );
    const layout = computeSequenceLayout(slideDurs, col.slides);

    for (let i = 0; i < layout.segments.length; i++) {
      const seg = layout.segments[i];
      const voiceEnd = seg.voiceStartTime + clipDurations[i];
      assert.ok(
        voiceEnd + SLIDE_TAIL_BREATH <= seg.endTime + 0.011,
        `${col.id} slide #${i + 1} voice ends at ${voiceEnd} but slide ends at ${seg.endTime}`
      );
      if (i < layout.segments.length - 1) {
        assert.ok(
          voiceEnd < layout.segments[i + 1].startTime - 0.5,
          `${col.id} slide #${i + 1} voice spills into slide #${i + 2}`
        );
      }
    }
  }
});

test("EXPRESSIVE CHOREOGRAPHY: squash-and-stretch, living 'none' zones, and 4-band kinetic staging all animate vividly and settle cleanly", () => {
  const bands = buildBandsFromCuts([0, 0.25, 0.52, 0.77, 1], 2);
  const act1 = computeZonesChoreography(bands, 0.1, 0.7, 0.6, 1.1, 1);
  // Band 0 is actively entering with anisotropic squash-and-stretch while later bands haven't entered yet
  assert.ok(act1[0].opacity > 0.3);
  assert.notEqual(
    Math.round(act1[0].scaleX * 1000),
    Math.round(act1[0].scaleY * 1000),
    "Entering band should exhibit squash-and-stretch (scaleX !== scaleY)"
  );
  assert.equal(act1[3].opacity, 0, "Act 4 band should wait for its staggered cue");

  // Mid-slide: even a zone with liveMotion='none' should have subtle living motion (never frozen)
  const noneZones = [
    {
      x: 0,
      y: 0,
      w: 1,
      h: 0.3,
      enterStart: 0.02,
      enterEnd: 0.18,
      motion: "drop" as const,
      liveMotion: "none" as const,
    },
  ];
  const midNone = computeZonesChoreography(noneZones, 0.55, 0.85, 0.9, 1.1, 1);
  assert.ok(
    Math.abs(midNone[0].scale - 1) > 0.005 ||
      Math.abs(midNone[0].ty) > 0.001 ||
      Math.abs(midNone[0].rotation) > 0.001,
    "Zones with liveMotion='none' should still breathe softly with speech"
  );

  // Final settle (progress=1, settleDamp=0): every band rests cleanly at 1.0x alignment
  const settled = computeZonesChoreography(bands, 1.0, 0.5, 0, 1.1, 0);
  for (const s of settled) {
    assert.equal(s.opacity, 1);
    assert.ok(Math.abs(s.tx) < 0.001);
    assert.ok(Math.abs(s.ty) < 0.001);
    assert.ok(Math.abs(s.rotation) < 0.001);
    assert.ok(Math.abs(s.scaleX - 1) < 0.001);
    assert.ok(Math.abs(s.scaleY - 1) < 0.001);
  }
});
