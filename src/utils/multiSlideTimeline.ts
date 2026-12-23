import {
  ALL_TRANSITION_TYPES,
  VIDEO_SLIDES,
  type PosterCategory,
  type SlideCinemaProfile,
  type SlideZone,
  type TransitionType,
  type VideoSlideConfig,
} from "../data/videoSlides";
import {
  buildSubtitleCues,
  clamp01,
  easeAnticipateOvershoot,
  easeInOutQuart,
  easeInOutSine,
  easeOutQuint,
  estimateScriptDuration,
  getMotionIntensityFactor,
  segmentProgress,
  springDamp,
  type FloatingLeaf,
  type MotionIntensity,
  type SubtitleCue,
} from "./animationTimeline";
import {
  sampleSpeechEnergy,
  type SpeechAudioProfile,
} from "./audioSplit";

export {
  ALL_TRANSITION_TYPES,
  getMotionIntensityFactor,
  type MotionIntensity,
  type PosterCategory,
  type SlideCinemaProfile,
  type TransitionType,
};

export const SLIDE_TRANSITION_DURATION = 0.65;
export const SLIDE_TAIL_BREATH = 0.72;

export function getSlideVoiceLead(slideIndex: number): number {
  return slideIndex === 0 ? 0.08 : 0.28;
}

/**
 * Computes the exact slide duration guaranteed to hold the poster on screen
 * for its full spoken narration plus a clean breath before transitioning.
 */
export function computeSlideDurationForVoice(
  voiceDurationSec: number,
  slideIndex: number
): number {
  const lead = getSlideVoiceLead(slideIndex);
  return Math.ceil((lead + voiceDurationSec + SLIDE_TAIL_BREATH) * 100) / 100;
}

export type SlideSegment = {
  slideIndex: number;
  slideId: string;
  startTime: number;
  endTime: number;
  duration: number;
  voiceStartTime: number;
  transitionType: TransitionType;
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
  /** Cinema transition family for the active slide entrance */
  transitionType: TransitionType;
};

export type ZoneRenderState = {
  opacity: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  tx: number;
  ty: number;
  rotation: number;
  /** 0..1 contact ripple pulse triggered as the zone lands */
  landingPulse: number;
};

export type MotionHierarchyWeights = {
  /** Level 1: Ambient particles, drifting leaves, gentle light wash */
  ambient: number;
  /** Level 2: Primary character, object & illustrated zone narrative motion */
  narrative: number;
  /** Level 3: Focal highlights, expressive beats, spotlight & transitions */
  highlight: number;
};

export type GenericSlideMotion = {
  progress: number;
  cardScale: number;
  cardOpacity: number;
  cameraScale: number;
  cameraOffsetX: number;
  cameraOffsetY: number;
  cameraRotation: number;
  /** Subtle multi-layer parallax drift for ambient & midground depth */
  parallaxX: number;
  parallaxY: number;
  /** Real-time or fallback vocal activity 0..1 */
  speechEnergy: number;
  /** Level 3 focal spotlight emphasis 0..1 */
  focalHighlight: number;
  /** 3-tier motion hierarchy weights ensuring clean visual focus */
  hierarchy: MotionHierarchyWeights;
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

export type SlideMotionOptions = {
  intensity?: MotionIntensity;
  speechProfile?: SpeechAudioProfile | null;
};

/**
 * Estimates initial per-slide durations before real audio buffers decode.
 */
export function estimateDefaultSlideDurations(
  slides: VideoSlideConfig[] = VIDEO_SLIDES
): number[] {
  return slides.map((slide) => {
    const clean = slide.ptNarration.trim();
    if (!clean) return 5.0;
    const est = Math.max(
      4.8,
      Math.min(30.0, Math.round((clean.length / 14.5 + 1.35) * 10) / 10)
    );
    return slide.animationMode === "poster1-sprites"
      ? estimateScriptDuration(clean)
      : est;
  });
}

/**
 * Resolves a slide's cinema transition while guaranteeing consecutive slides
 * never repeat the exact same transition family.
 */
export function resolveSlideTransition(
  slide: VideoSlideConfig,
  slideIndex: number,
  prevTransition: TransitionType | null
): TransitionType {
  const preferred = slide.cinemaProfile?.transition;
  if (preferred && preferred !== prevTransition) {
    return preferred;
  }
  const fallback =
    ALL_TRANSITION_TYPES[slideIndex % ALL_TRANSITION_TYPES.length];
  if (fallback !== prevTransition) {
    return fallback;
  }
  return ALL_TRANSITION_TYPES[(slideIndex + 1) % ALL_TRANSITION_TYPES.length];
}

/**
 * Computes exact non-overlapping timeline segments for all slides.
 */
export function computeSequenceLayout(
  slideDurations: number[],
  slides: VideoSlideConfig[] = VIDEO_SLIDES
): SequenceLayout {
  let cursor = 0;
  let lastTransition: TransitionType | null = null;

  const segments: SlideSegment[] = slides.map((slide, idx) => {
    const raw = slideDurations[idx];
    const duration =
      typeof raw === "number" && Number.isFinite(raw) && raw > 1
        ? Math.round(raw * 100) / 100
        : 6;
    const startTime = Math.round(cursor * 100) / 100;
    const endTime = Math.round((startTime + duration) * 100) / 100;
    const voiceOffset = getSlideVoiceLead(idx);
    const transitionType = resolveSlideTransition(slide, idx, lastTransition);
    lastTransition = transitionType;
    cursor = endTime;
    return {
      slideIndex: idx,
      slideId: slide.id,
      startTime,
      endTime,
      duration,
      voiceStartTime: Math.round((startTime + voiceOffset) * 100) / 100,
      transitionType,
    };
  });

  return {
    totalDuration: Math.round(cursor * 100) / 100,
    segments,
  };
}

/**
 * Resolves which slide is active at `globalTime`, along with local timing
 * and smooth cinema cross-transition blend from the previous slide.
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
      transitionType: "organicDissolve",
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

  const localTime = Math.max(
    0,
    Math.min(clamped - active.startTime, active.duration)
  );
  const localProgress = clamp01(localTime / Math.max(0.1, active.duration));

  if (active.slideIndex > 0 && localTime < SLIDE_TRANSITION_DURATION) {
    const t = clamp01(localTime / SLIDE_TRANSITION_DURATION);
    return {
      slideIndex: active.slideIndex,
      localTime,
      localDuration: active.duration,
      localProgress,
      previousSlideIndex: active.slideIndex - 1,
      transitionProgress: easeInOutQuart(t),
      transitionType: active.transitionType,
    };
  }

  return {
    slideIndex: active.slideIndex,
    localTime,
    localDuration: active.duration,
    localProgress,
    previousSlideIndex: null,
    transitionProgress: 1,
    transitionType: active.transitionType,
  };
}

/**
 * Builds globally-timed PT-PT subtitle cues across every slide using strictly
 * the authorized text written on each student poster.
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
        ? Math.min(
            rawVoiceDur,
            Math.max(0.8, seg.endTime - seg.voiceStartTime - 0.1)
          )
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
 * Pure reusable choreography solver used by BOTH hand-authored zoned posters and
 * auto-banded kinetic posters. Provides 6A-Slide-1-grade elastic anticipation,
 * directional squash-and-stretch on flight & landing impact, subtle contact pulses,
 * and continuous voice-synced living motion (even on `none` zones so nothing freezes).
 */
export function computeZonesChoreography(
  zones: SlideZone[],
  progress: number,
  speechEnergy: number,
  highlightWeight: number,
  motionGain: number,
  settleDamp: number,
  reducedMotion = false
): ZoneRenderState[] {
  if (reducedMotion) {
    return zones.map(() => ({
      opacity: 1,
      scale: 1,
      scaleX: 1,
      scaleY: 1,
      tx: 0,
      ty: 0,
      rotation: 0,
      landingPulse: 0,
    }));
  }

  const speechBoost = 0.8 + speechEnergy * 0.45;
  const gain = Math.min(1.25, motionGain);

  return zones.map((zone, idx) => {
    const p = segmentProgress(progress, zone.enterStart, zone.enterEnd);
    const antOvershoot = easeAnticipateOvershoot(p, 0.14, 1.42);
    const eased = easeOutQuint(p);
    const inFlightBell = p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0;

    let tx = 0;
    let ty = 0;
    let scale = 1;
    let stretchX = 0;
    let stretchY = 0;
    let rotation = 0;

    if (zone.motion === "drop") {
      ty = (1 - eased) * -0.26 * gain;
      scale = 0.68 + 0.32 * antOvershoot;
      rotation = (1 - eased) * -0.075 * gain;
      stretchY += inFlightBell * 0.085 * gain;
      stretchX -= inFlightBell * 0.048 * gain;
    } else if (zone.motion === "slideUp") {
      ty = (1 - eased) * 0.28 * gain;
      scale = 0.74 + 0.26 * antOvershoot;
      stretchY += inFlightBell * 0.08 * gain;
      stretchX -= inFlightBell * 0.045 * gain;
    } else if (zone.motion === "slideLeft") {
      tx = (1 - eased) * -0.34 * gain;
      scale = 0.78 + 0.22 * antOvershoot;
      rotation = (1 - eased) * -0.105 * gain;
      stretchX += inFlightBell * 0.085 * gain;
      stretchY -= inFlightBell * 0.048 * gain;
    } else if (zone.motion === "slideRight") {
      tx = (1 - eased) * 0.34 * gain;
      scale = 0.78 + 0.22 * antOvershoot;
      rotation = (1 - eased) * 0.105 * gain;
      stretchX += inFlightBell * 0.085 * gain;
      stretchY -= inFlightBell * 0.048 * gain;
    } else if (zone.motion === "zoomSpin") {
      scale = 0.32 + 0.68 * antOvershoot;
      rotation = (1 - eased) * -0.34 * gain;
      stretchX += inFlightBell * 0.05 * gain;
      stretchY -= inFlightBell * 0.04 * gain;
    } else {
      // "pop"
      scale = 0.44 + 0.56 * antOvershoot;
      ty = (1 - eased) * 0.075 * gain;
      stretchX += inFlightBell * 0.06 * gain;
      stretchY -= inFlightBell * 0.045 * gain;
    }

    // Elastic landing squash-and-rebound impulse right as the zone settles into place
    const landingT = segmentProgress(
      progress,
      zone.enterEnd - 0.02,
      zone.enterEnd + 0.16
    );
    const landingImpulse = springDamp(landingT, 5.8, 17) * settleDamp;
    scale += landingImpulse * 0.036 * gain;
    stretchX += landingImpulse * 0.068 * gain;
    stretchY -= landingImpulse * 0.058 * gain;

    const landingPulse =
      landingT > 0 && landingT < 1 ? landingT * settleDamp : 0;

    // Continuous expressive living motion after landing — synced to spoken energy
    if (p >= 0.9) {
      const tLive = Math.max(0, progress - zone.enterEnd);
      const liveAmp = gain * speechBoost * settleDamp;
      const mode = zone.liveMotion ?? "none";

      if (mode === "hop") {
        const rawSin = Math.sin(tLive * 12.5 + idx * 1.3);
        const hopWave = Math.pow(Math.abs(rawSin), 1.35);
        ty += hopWave * -0.028 * liveAmp;
        rotation += Math.sin(tLive * 10 + idx) * 0.055 * liveAmp;
        scale += Math.sin(tLive * 12.5 + idx) * 0.028 * liveAmp;
        // Squash slightly at bottom of hop, stretch upward at apex
        stretchY += (hopWave - 0.45) * 0.065 * liveAmp;
        stretchX -= (hopWave - 0.45) * 0.042 * liveAmp;
      } else if (mode === "wiggle") {
        const wig = Math.sin(tLive * 13.5 + idx);
        rotation += wig * 0.068 * liveAmp;
        ty += Math.sin(tLive * 15.5 + idx) * 0.011 * liveAmp;
        stretchX += Math.abs(wig) * 0.028 * liveAmp;
        stretchY -= Math.abs(wig) * 0.02 * liveAmp;
      } else if (mode === "bounce") {
        const bounceWave = Math.pow(Math.abs(Math.sin(tLive * 11.5 + idx)), 1.3);
        ty += bounceWave * -0.024 * liveAmp;
        scale += Math.sin(tLive * 11.5 + idx) * 0.024 * liveAmp;
        stretchY += (bounceWave - 0.45) * 0.055 * liveAmp;
        stretchX -= (bounceWave - 0.45) * 0.036 * liveAmp;
      } else if (mode === "sway") {
        rotation += Math.sin(tLive * 9.5 + idx) * 0.045 * liveAmp;
        ty += Math.sin(tLive * 11.5 + idx * 0.7) * 0.011 * liveAmp;
        scale += Math.sin(tLive * 8.5 + idx) * 0.016 * liveAmp;
      } else if (mode === "pulse") {
        const pulseBeat =
          (Math.sin(tLive * 11.5 + idx) * 0.028 + highlightWeight * 0.024) *
          liveAmp;
        scale += pulseBeat;
        ty += -Math.max(0, pulseBeat) * 0.16;
      } else {
        // Formerly static "none" zones now breathe rhythmically with speech while staying 100% legible
        const breath =
          (Math.sin(tLive * 7.8 + idx * 1.1) * 0.014 +
            highlightWeight * 0.018) *
          liveAmp;
        scale += breath;
        ty += Math.sin(tLive * 6.4 + idx) * 0.0055 * liveAmp;
        rotation += Math.sin(tLive * 5.2 + idx) * 0.014 * liveAmp;
      }
    }

    const scaleX = Math.max(0.2, scale * (1 + stretchX));
    const scaleY = Math.max(0.2, scale * (1 + stretchY));

    return {
      opacity: clamp01(p * 2.9),
      scale,
      scaleX,
      scaleY,
      tx,
      ty,
      rotation,
      landingPulse,
    };
  });
}

/**
 * Computes cinema-grade EcoAnima 2.0 motion choreography with:
 * - Natural anticipation, spring overshoot & smooth damped settle
 * - 3-tier motion hierarchy (ambient / narrative / highlight)
 * - Real speech-envelope synchronization (with organic fallback)
 * - Poster-category awareness (character / symbol / landscape / typography)
 * - Full poster integrity and readable text throughout the slide
 */
export function computeGenericSlideMotion(
  slide: VideoSlideConfig,
  localTime: number,
  localDuration: number,
  reducedMotion = false,
  options: SlideMotionOptions = {}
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
      parallaxX: 0,
      parallaxY: 0,
      speechEnergy: 0,
      focalHighlight: 0,
      hierarchy: { ambient: 0, narrative: 0, highlight: 0 },
      zoneStates: zones.map(() => ({
        opacity: 1,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        tx: 0,
        ty: 0,
        rotation: 0,
        landingPulse: 0,
      })),
      leaves: [],
      sparkles: [],
      shimmerRatio: -1,
    };
  }

  const profile = slide.cinemaProfile;
  const category: PosterCategory = profile?.category ?? "symbol";
  const categoryBias = profile?.intensityBias ?? 1.0;
  const intensityScale =
    getMotionIntensityFactor(options.intensity ?? "equilibrada") * categoryBias;

  // Typography-heavy posters keep calmer displacement so every word stays effortless to read
  const legibilityDamp = category === "typography" ? 0.72 : 1.0;
  const motionGain = intensityScale * legibilityDamp;

  // Real speech envelope modulation
  const speechProfile = options.speechProfile ?? null;
  const speechEnergy = sampleSpeechEnergy(speechProfile, progress);

  // Smooth end-of-slide settle so every poster concludes cleanly at 1.0x framing
  const settleDamp =
    progress > 0.86 ? 1 - easeInOutQuart((progress - 0.86) / 0.14) : 1;

  // 3-Tier Motion Hierarchy weights
  const ambientWeight =
    clamp01(segmentProgress(progress, 0.04, 0.18)) * settleDamp * 0.85;
  const narrativeWeight =
    clamp01(segmentProgress(progress, 0.06, 0.16)) *
    (0.75 + speechEnergy * 0.25) *
    settleDamp;

  // Highlight beats driven by real speech phrase peaks (or cinemaProfile.accentBeats fallback)
  const beats =
    speechProfile && speechProfile.phraseWindows.length > 0
      ? speechProfile.phraseWindows.map((w) => w.peakAt)
      : (profile?.accentBeats ?? [0.24, 0.54, 0.8]);

  let beatPulse = 0;
  for (const beatAt of beats) {
    const dist = Math.abs(progress - beatAt);
    if (dist < 0.13) {
      const bell = Math.cos((dist / 0.13) * (Math.PI / 2));
      beatPulse = Math.max(beatPulse, bell * bell);
    }
  }
  const highlightWeight = clamp01(beatPulse * (0.65 + speechEnergy * 0.35)) * settleDamp;
  const focalHighlight = highlightWeight;

  // Card entrance: elastic spring reveal onto the cinema stage
  const isKinetic = slide.animationMode === "kinetic";
  const cardInRaw = segmentProgress(progress, 0.0, isKinetic ? 0.12 : 0.085);
  const cardSpring = easeAnticipateOvershoot(cardInRaw, 0.12, 1.25);
  const cardIn = easeOutQuint(cardInRaw);
  // Kinetic posters float gracefully inside a ~4% cinema stage margin so their full
  // floating/tilting/breathing choreography is vividly visible with ZERO cropped text!
  const restCardScale = isKinetic ? 0.945 : 0.985;
  const cardScale = isKinetic
    ? 0.87 + (restCardScale - 0.87) * cardSpring
    : 0.945 + (restCardScale - 0.945) * cardSpring;
  const cardOpacity = Math.max(0.42, cardIn);

  // Cinematographic camera choreography
  let cameraScale = 1;
  let cameraOffsetX = 0;
  let cameraOffsetY = 0;
  let cameraRotation = 0;

  if (
    isKinetic &&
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
    const segT = easeInOutQuart(segmentProgress(progress, prev.at, next.at));
    const rawScale = prev.scale + (next.scale - prev.scale) * segT;
    const rawX = prev.offsetX + (next.offsetX - prev.offsetX) * segT;
    const rawY = prev.offsetY + (next.offsetY - prev.offsetY) * segT;
    const rawRot = prev.rotation + (next.rotation - prev.rotation) * segT;

    // Vivid floating paper-stage motion that breathes with speech energy while keeping
    // 100% of all four poster edges completely inside the viewport!
    const gainClamped = Math.min(1.22, motionGain);
    const normalizedZoom = Math.min(1, Math.max(0, (rawScale - 1) / 0.24));
    const voicePulse =
      (highlightWeight * 0.018 + Math.sin(progress * Math.PI * 3.2) * 0.012) *
      gainClamped *
      settleDamp;
    cameraScale = Math.min(
      1.048,
      1 + normalizedZoom * 0.026 * gainClamped + Math.max(0, voicePulse)
    );

    const floatX =
      Math.sin(progress * Math.PI * 2.4) * 0.012 * gainClamped * settleDamp;
    const floatY =
      Math.sin(progress * Math.PI * 4.0) * 0.011 * gainClamped * settleDamp -
      highlightWeight * 0.006 * gainClamped * settleDamp;

    const maxSafePan = 0.019;
    cameraOffsetX = Math.max(
      -maxSafePan,
      Math.min(maxSafePan, rawX * 0.16 * gainClamped + floatX)
    );
    cameraOffsetY = Math.max(
      -maxSafePan,
      Math.min(maxSafePan, rawY * 0.16 * gainClamped + floatY)
    );
    cameraRotation = Math.max(
      -0.018,
      Math.min(
        0.018,
        (rawRot * 0.55 + Math.sin(progress * Math.PI * 3.0) * 0.011) *
          gainClamped *
          settleDamp
      )
    );
  } else {
    // Organic breathing & subtle focal emphasis on zoned posters
    const focalX = profile?.focalPoint?.x ?? 0.5;
    const focalY = profile?.focalPoint?.y ?? 0.5;
    const breath =
      Math.sin(progress * Math.PI * 2.2) * 0.016 * motionGain * settleDamp;
    const voiceFocus = highlightWeight * 0.014 * motionGain;
    cameraScale = Math.min(1.036, 1 + Math.max(0, breath) + voiceFocus);
    const maxZonedPan = Math.min(0.016, Math.max(0.004, (cameraScale - 1) * 0.36));
    cameraOffsetX = Math.max(
      -maxZonedPan,
      Math.min(maxZonedPan, (0.5 - focalX) * voiceFocus * 0.4)
    );
    cameraOffsetY = Math.max(
      -maxZonedPan,
      Math.min(
        maxZonedPan,
        (0.5 - focalY) * voiceFocus * 0.4 +
          Math.sin(progress * Math.PI * 3.0) * 0.005 * motionGain * settleDamp
      )
    );
    cameraRotation = Math.max(
      -0.011,
      Math.min(
        0.011,
        Math.sin(progress * Math.PI * 2.4) * 0.006 * motionGain * settleDamp
      )
    );
  }

  // Multi-layer depth parallax drift (used by ambient particles, backdrops & midground highlights)
  const parallaxX =
    (cameraOffsetX * 0.65 + Math.sin(progress * Math.PI * 2.2) * 0.016) *
    motionGain *
    settleDamp;
  const parallaxY =
    (cameraOffsetY * 0.65 + Math.cos(progress * Math.PI * 1.8) * 0.014) *
    motionGain *
    settleDamp;

  // Expressive zone entrances with anticipation, squash-and-stretch & living motion
  const zoneStates = computeZonesChoreography(
    zones,
    progress,
    speechEnergy,
    highlightWeight,
    motionGain,
    settleDamp
  );

  // Level 1 Ambient: Organic curved drifting eco-leaves along the margins
  const leaves: FloatingLeaf[] = [];
  const leafSeeds = [
    { x: 0.065, speed: 0.44, phase: 0.08, size: 11.5 },
    { x: 0.935, speed: 0.4, phase: 0.28, size: 12 },
    { x: 0.11, speed: 0.36, phase: 0.52, size: 9.5 },
    { x: 0.89, speed: 0.48, phase: 0.72, size: 10.5 },
    { x: 0.085, speed: 0.33, phase: 0.88, size: 8.8 },
    { x: 0.915, speed: 0.42, phase: 0.18, size: 9.2 },
  ];
  leafSeeds.forEach((seed, idx) => {
    const cycle = (progress * seed.speed * 1.9 + seed.phase) % 1;
    const y = 0.92 - cycle * 0.86;
    const driftX =
      seed.x +
      Math.sin(cycle * Math.PI * 2.8 + idx * 1.1) * 0.028 +
      parallaxX * 0.65;
    const alpha = Math.sin(cycle * Math.PI) * 0.68 * ambientWeight;
    if (alpha > 0.02) {
      leaves.push({
        x: driftX,
        y,
        size: seed.size,
        rotation: cycle * Math.PI * 2.2 + Math.sin(cycle * 6) * 0.45 + idx,
        opacity: alpha,
        color: slide.accentColors[idx % slide.accentColors.length],
      });
    }
  });

  // Level 3 Highlight: Four-point eco-sparkles synchronized to speech energy
  const sparkles = slide.sparkles.map((sp) => {
    const spProg = segmentProgress(progress, sp.start, sp.end);
    const baseOpacity =
      progress >= sp.start && progress <= sp.end
        ? Math.sin(spProg * Math.PI) * 0.94
        : 0;
    const opacity = clamp01(baseOpacity * (0.76 + speechEnergy * 0.38));
    return {
      x: sp.x,
      y: sp.y,
      color: sp.color,
      size: sp.size * (0.62 + 0.48 * opacity) * Math.min(1.22, intensityScale),
      opacity,
    };
  });

  const shimmerRatio =
    progress >= 0.76 && progress <= 0.94
      ? easeInOutSine(segmentProgress(progress, 0.76, 0.94))
      : -1;

  return {
    progress,
    cardScale,
    cardOpacity,
    cameraScale,
    cameraOffsetX,
    cameraOffsetY,
    cameraRotation,
    parallaxX,
    parallaxY,
    speechEnergy,
    focalHighlight,
    hierarchy: {
      ambient: ambientWeight,
      narrative: narrativeWeight,
      highlight: highlightWeight,
    },
    zoneStates,
    leaves,
    sparkles,
    shimmerRatio,
  };
}
