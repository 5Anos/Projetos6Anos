import { VIDEO_SLIDES, type VideoSlideConfig } from "../data/videoSlides";
import {
  buildSubtitleCues,
  clamp01,
  easeInOutSine,
  easeOutBack,
  easeOutCubic,
  estimateScriptDuration,
  segmentProgress,
  type FloatingLeaf,
  type SubtitleCue,
} from "./animationTimeline";

export const SLIDE_TRANSITION_DURATION = 0.55;
export const SLIDE_TAIL_BREATH = 0.75;

export type SlideSegment = {
  slideIndex: number;
  slideId: string;
  startTime: number;
  endTime: number;
  duration: number;
  voiceStartTime: number;
};

export type SequenceLayout = {
  totalDuration: number;
  segments: SlideSegment[];
};

export type ActiveSequenceState = {
  slideIndex: number;
  localTime: number;
  localDuration: number;
  localProgress: number;
  /** Index of the outgoing slide during the cross-transition window, else null */
  previousSlideIndex: number | null;
  /** 0..1 cross-transition blend when entering a new slide (1 = fully settled) */
  transitionProgress: number;
};

export type ZoneRenderState = {
  opacity: number;
  scale: number;
  tx: number;
  ty: number;
  rotation: number;
};

export type GenericSlideMotion = {
  progress: number;
  cardScale: number;
  cardOpacity: number;
  cameraScale: number;
  cameraOffsetX: number;
  cameraOffsetY: number;
  cameraRotation: number;
  zoneStates: ZoneRenderState[];
  leaves: FloatingLeaf[];
  sparkles: Array<{
    x: number;
    y: number;
    color: string;
    size: number;
    opacity: number;
  }>;
  shimmerRatio: number;
};

/**
 * Estimates initial per-slide durations before real WAV buffers decode.
 */
export function estimateDefaultSlideDurations(
  slides: VideoSlideConfig[] = VIDEO_SLIDES
): number[] {
  return slides.map((slide) => {
    const clean = slide.ptNarration.trim();
    if (!clean) return 5.5;
    const est = Math.max(5.2, Math.round((clean.length / 15.2 + 1.15) * 10) / 10);
    return slide.animationMode === "poster1-sprites"
      ? estimateScriptDuration(clean)
      : est;
  });
}

/**
 * Computes exact non-overlapping timeline segments for all slides.
 */
export function computeSequenceLayout(
  slideDurations: number[],
  slides: VideoSlideConfig[] = VIDEO_SLIDES
): SequenceLayout {
  let cursor = 0;
  const segments: SlideSegment[] = slides.map((slide, idx) => {
    const raw = slideDurations[idx];
    const duration =
      typeof raw === "number" && Number.isFinite(raw) && raw > 1
        ? Math.round(raw * 100) / 100
        : 6;
    const startTime = Math.round(cursor * 100) / 100;
    const endTime = Math.round((startTime + duration) * 100) / 100;
    const voiceOffset = idx === 0 ? 0.04 : 0.24;
    cursor = endTime;
    return {
      slideIndex: idx,
      slideId: slide.id,
      startTime,
      endTime,
      duration,
      voiceStartTime: Math.round((startTime + voiceOffset) * 100) / 100,
    };
  });

  return {
    totalDuration: Math.round(cursor * 100) / 100,
    segments,
  };
}

/**
 * Resolves which slide is active at `globalTime`, along with local timing
 * and optional cross-transition blend from the previous slide.
 */
export function getSequenceFrameState(
  layout: SequenceLayout,
  globalTime: number
): ActiveSequenceState {
  if (layout.segments.length === 0) {
    return {
      slideIndex: 0,
      localTime: 0,
      localDuration: 1,
      localProgress: 0,
      previousSlideIndex: null,
      transitionProgress: 1,
    };
  }

  const clamped = Math.max(0, Math.min(globalTime, layout.totalDuration));

  let active = layout.segments[layout.segments.length - 1];
  for (const seg of layout.segments) {
    if (clamped < seg.endTime) {
      active = seg;
      break;
    }
  }

  const localTime = Math.max(0, Math.min(clamped - active.startTime, active.duration));
  const localProgress = clamp01(localTime / Math.max(0.1, active.duration));

  if (active.slideIndex > 0 && localTime < SLIDE_TRANSITION_DURATION) {
    const t = clamp01(localTime / SLIDE_TRANSITION_DURATION);
    return {
      slideIndex: active.slideIndex,
      localTime,
      localDuration: active.duration,
      localProgress,
      previousSlideIndex: active.slideIndex - 1,
      transitionProgress: easeInOutSine(t),
    };
  }

  return {
    slideIndex: active.slideIndex,
    localTime,
    localDuration: active.duration,
    localProgress,
    previousSlideIndex: null,
    transitionProgress: 1,
  };
}

/**
 * Builds globally-timed PT-PT subtitle cues across every slide.
 */
export function buildSequenceSubtitleCues(
  layout: SequenceLayout,
  slides: VideoSlideConfig[] = VIDEO_SLIDES,
  voiceDurations?: Array<number | null>
): SubtitleCue[] {
  const allCues: SubtitleCue[] = [];
  let nextId = 0;

  layout.segments.forEach((seg, idx) => {
    const slide = slides[idx];
    if (!slide) return;
    const rawVoiceDur = voiceDurations?.[idx];
    const spokenWindow =
      typeof rawVoiceDur === "number" && rawVoiceDur > 0.8
        ? Math.min(rawVoiceDur, Math.max(0.8, seg.endTime - seg.voiceStartTime - 0.1))
        : Math.max(1, seg.duration - 0.55);

    const localCues = buildSubtitleCues(slide.ptNarration, spokenWindow);
    for (const cue of localCues) {
      allCues.push({
        id: nextId++,
        text: cue.text,
        startTime: seg.voiceStartTime + cue.startTime,
        endTime: Math.min(seg.endTime - 0.08, seg.voiceStartTime + cue.endTime),
      });
    }
  });

  return allCues;
}

/**
 * Computes lively, unmistakable motion-graphics transforms (dramatic part-by-part
 * text & image entrances, continuous rocking/hopping/pulsing, 3-stage story camera
 * focus zooms/pans, drifting eco-leaves, 4-point sparkles, and closing sheen).
 */
export function computeGenericSlideMotion(
  slide: VideoSlideConfig,
  localTime: number,
  localDuration: number,
  reducedMotion = false
): GenericSlideMotion {
  const progress = clamp01(localTime / Math.max(0.1, localDuration));
  const zones = slide.zones ?? [];

  if (reducedMotion) {
    return {
      progress,
      cardScale: 1,
      cardOpacity: 1,
      cameraScale: 1,
      cameraOffsetX: 0,
      cameraOffsetY: 0,
      cameraRotation: 0,
      zoneStates: zones.map(() => ({
        opacity: 1,
        scale: 1,
        tx: 0,
        ty: 0,
        rotation: 0,
      })),
      leaves: [],
      sparkles: [],
      shimmerRatio: -1,
    };
  }

  const settleDamp = progress > 0.9 ? 1 - easeInOutSine((progress - 0.9) / 0.1) : 1;

  const cardIn = easeOutCubic(segmentProgress(progress, 0.0, 0.07));
  const cardScale = 0.94 + 0.06 * cardIn;
  const cardOpacity = Math.max(0.35, cardIn);

  let cameraScale = 1;
  let cameraOffsetX = 0;
  let cameraOffsetY = 0;
  let cameraRotation = 0;

  if (
    slide.animationMode === "kinetic" &&
    slide.cameraKeyframes &&
    slide.cameraKeyframes.length >= 2
  ) {
    const kfs = slide.cameraKeyframes;
    let prev = kfs[0];
    let next = kfs[kfs.length - 1];
    for (let i = 0; i < kfs.length - 1; i++) {
      if (progress >= kfs[i].at && progress <= kfs[i + 1].at) {
        prev = kfs[i];
        next = kfs[i + 1];
        break;
      }
    }
    const segT = easeInOutSine(segmentProgress(progress, prev.at, next.at));
    cameraScale = prev.scale + (next.scale - prev.scale) * segT;
    cameraOffsetX = prev.offsetX + (next.offsetX - prev.offsetX) * segT;
    cameraOffsetY = prev.offsetY + (next.offsetY - prev.offsetY) * segT;
    cameraRotation = prev.rotation + (next.rotation - prev.rotation) * segT;
  } else {
    // Gentle lively breath on zoned posters
    cameraScale = 1 + Math.sin(progress * Math.PI * 2) * 0.018 * settleDamp;
  }

  const zoneStates: ZoneRenderState[] = zones.map((zone, idx) => {
    const p = segmentProgress(progress, zone.enterStart, zone.enterEnd);
    const popped = easeOutBack(p, 1.55);
    const eased = easeOutCubic(p);

    let tx = 0;
    let ty = 0;
    let scale = 1;
    let rotation = 0;

    if (zone.motion === "drop") {
      ty = (1 - eased) * -0.26;
      scale = 0.65 + 0.35 * popped;
      rotation = (1 - eased) * -0.08;
    } else if (zone.motion === "slideUp") {
      ty = (1 - eased) * 0.32;
      scale = 0.72 + 0.28 * popped;
    } else if (zone.motion === "slideLeft") {
      tx = (1 - eased) * -0.42;
      scale = 0.78 + 0.22 * popped;
      rotation = (1 - eased) * -0.14;
    } else if (zone.motion === "slideRight") {
      tx = (1 - eased) * 0.42;
      scale = 0.78 + 0.22 * popped;
      rotation = (1 - eased) * 0.14;
    } else if (zone.motion === "zoomSpin") {
      scale = 0.25 + 0.75 * popped;
      rotation = (1 - eased) * -0.35;
    } else {
      // dramatic pop
      scale = 0.38 + 0.62 * popped;
      ty = (1 - eased) * 0.08;
    }

    // Continuous unmistakable living motion after the element lands
    if (p >= 0.96 && zone.liveMotion && zone.liveMotion !== "none") {
      const tLive = progress - zone.enterEnd;
      if (zone.liveMotion === "hop") {
        ty += Math.abs(Math.sin(tLive * 22 + idx * 1.4)) * -0.032 * settleDamp;
        rotation += Math.sin(tLive * 16 + idx) * 0.075 * settleDamp;
        scale += Math.sin(tLive * 22 + idx) * 0.035 * settleDamp;
      } else if (zone.liveMotion === "wiggle") {
        rotation += Math.sin(tLive * 20 + idx) * 0.085 * settleDamp;
        ty += Math.sin(tLive * 24 + idx) * 0.012 * settleDamp;
      } else if (zone.liveMotion === "bounce") {
        ty += Math.abs(Math.sin(tLive * 18 + idx)) * -0.024 * settleDamp;
        scale += Math.sin(tLive * 18 + idx) * 0.025 * settleDamp;
      } else if (zone.liveMotion === "sway") {
        rotation += Math.sin(tLive * 14 + idx) * 0.045 * settleDamp;
        ty += Math.sin(tLive * 16) * 0.01 * settleDamp;
      } else if (zone.liveMotion === "pulse") {
        scale += Math.sin(tLive * 18 + idx) * 0.042 * settleDamp;
      }
    }

    return {
      opacity: clamp01(p * 2.8),
      scale,
      tx,
      ty,
      rotation,
    };
  });

  const leaves: FloatingLeaf[] = [];
  const leafFade = clamp01(segmentProgress(progress, 0.05, 0.18)) * settleDamp;
  const leafSeeds = [
    { x: 0.08, speed: 0.48, phase: 0.12, size: 11 },
    { x: 0.92, speed: 0.42, phase: 0.38, size: 12 },
    { x: 0.12, speed: 0.38, phase: 0.67, size: 9.5 },
    { x: 0.88, speed: 0.52, phase: 0.84, size: 10.5 },
  ];
  leafSeeds.forEach((seed, idx) => {
    const cycle = (progress * seed.speed * 1.9 + seed.phase) % 1;
    const y = 0.9 - cycle * 0.8;
    const driftX = seed.x + Math.sin(cycle * Math.PI * 3 + idx) * 0.022;
    const alpha = Math.sin(cycle * Math.PI) * 0.65 * leafFade;
    if (alpha > 0.02) {
      leaves.push({
        x: driftX,
        y,
        size: seed.size,
        rotation: cycle * Math.PI * 2 + idx,
        opacity: alpha,
        color: slide.accentColors[idx % slide.accentColors.length],
      });
    }
  });

  const sparkles = slide.sparkles.map((sp) => {
    const spProg = segmentProgress(progress, sp.start, sp.end);
    const opacity =
      progress >= sp.start && progress <= sp.end
        ? Math.sin(spProg * Math.PI) * 0.95
        : 0;
    return {
      x: sp.x,
      y: sp.y,
      color: sp.color,
      size: sp.size * (0.55 + 0.45 * opacity),
      opacity,
    };
  });

  const shimmerRatio =
    progress >= 0.76 && progress <= 0.93
      ? segmentProgress(progress, 0.76, 0.93)
      : -1;

  return {
    progress,
    cardScale,
    cardOpacity,
    cameraScale,
    cameraOffsetX,
    cameraOffsetY,
    cameraRotation,
    zoneStates,
    leaves,
    sparkles,
    shimmerRatio,
  };
}
