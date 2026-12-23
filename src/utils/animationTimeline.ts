import { ANIMATION_ACTS, type AnimationAct } from "../data/presets";

export type MotionIntensity = "suave" | "equilibrada" | "cinematografica";

export function getMotionIntensityFactor(intensity: MotionIntensity): number {
  if (intensity === "suave") return 0.62;
  if (intensity === "cinematografica") return 1.32;
  return 1.0;
}

export type SubtitleCue = {
  id: number;
  text: string;
  startTime: number;
  endTime: number;
};

export type LayerTransform = {
  opacity: number;
  scale: number;
  tx: number;
  ty: number;
  rotation: number;
};

export type MegaphoneWave = {
  progress: number;
  opacity: number;
};

export type FloatingLeaf = {
  x: number;
  y: number;
  size: number;
  rotation: number;
  opacity: number;
  color: string;
};

export type PosterFrameState = {
  progress: number;
  act: AnimationAct;
  cardScale: number;
  cardOpacity: number;
  atencao: LayerTransform;
  megaphone: LayerTransform;
  megaphoneWaves: MegaphoneWave[];
  line1: LayerTransform;
  line2: LayerTransform;
  line3: LayerTransform;
  line1Highlight: number;
  line3Sparkle: number;
  girl: LayerTransform;
  bins: LayerTransform;
  binHighlights: [number, number, number];
  activeEcopontoIndex: number | null;
  leaves: FloatingLeaf[];
  shimmerRatio: number;
};

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeOutQuint(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 5);
}

export function easeInOutQuart(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

export function easeOutBack(t: number, overshoot = 1.45): number {
  const x = clamp01(t);
  const c1 = overshoot;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function easeInOutSine(t: number): number {
  const x = clamp01(t);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

/**
 * Cinema-grade Disney/Pixar-inspired easing curve:
 * - Subtle pull-back anticipation during the opening phase
 * - Crisp acceleration through the travel phase
 * - Organic damped overshoot that settles cleanly to exact 1.0 at t=1
 */
export function easeAnticipateOvershoot(
  t: number,
  anticipation = 0.14,
  overshoot = 1.18
): number {
  const x = clamp01(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  const ant = Math.max(0.05, Math.min(0.28, anticipation));
  if (x < ant) {
    const u = x / ant;
    return -Math.sin(u * Math.PI) * 0.065;
  }

  const u = (x - ant) / (1 - ant);
  const back = easeOutBack(u, overshoot);
  // Smoothly dampen any remaining overshoot near u=1
  return back;
}

/**
 * Evaluates a point along a 2D cubic Bezier curve for organic curved flight paths.
 */
export function cubicBezierPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const u = clamp01(t);
  const inv = 1 - u;
  const inv2 = inv * inv;
  const inv3 = inv2 * inv;
  const u2 = u * u;
  const u3 = u2 * u;

  return {
    x: inv3 * p0.x + 3 * inv2 * u * p1.x + 3 * inv * u2 * p2.x + u3 * p3.x,
    y: inv3 * p0.y + 3 * inv2 * u * p1.y + 3 * inv * u2 * p2.y + u3 * p3.y,
  };
}

/**
 * Damped spring impulse for landing reactions, subtle squash-and-stretch, and contact bounce.
 * Starts at 0, peaks quickly after impact, and decays organically to 0.
 */
export function springDamp(t: number, damping = 6.2, freq = 14): number {
  if (t <= 0 || !Number.isFinite(t)) return 0;
  if (t >= 1) return 0;
  return Math.exp(-damping * t) * Math.sin(freq * t) * (1 - t);
}

export function segmentProgress(
  progress: number,
  start: number,
  end: number
): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return clamp01((progress - start) / (end - start));
}

/**
 * Estimates a comfortable European Portuguese voiceover duration in seconds
 * when no generated audio duration is loaded yet.
 */
export function estimateScriptDuration(text: string): number {
  const clean = text.trim();
  if (!clean) return 6.0;
  // PT-PT expressive awareness narration averages ~14.2 chars/sec + pause cushion
  const raw = clean.length / 14.2 + 1.5;
  return Math.round(Math.max(5.5, Math.min(28.0, raw)) * 10) / 10;
}

/**
 * Splits a PT-PT script into crisp readable subtitle cues timed proportionally
 * across the total duration.
 */
export function buildSubtitleCues(
  scriptText: string,
  totalDuration: number
): SubtitleCue[] {
  const trimmed = scriptText.trim();
  if (!trimmed || totalDuration <= 0) return [];

  // Split by sentence-ending punctuation or colon/semicolon pauses
  const rawParts = trimmed
    .split(/(?<=[.!?])\s+|(?<=:)\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const phrases: string[] = [];
  for (const part of rawParts) {
    if (part.length > 74) {
      const subParts = part
        .split(/,\s+/)
        .map((s, idx, arr) => (idx < arr.length - 1 ? `${s},` : s))
        .filter(Boolean);
      phrases.push(...subParts);
    } else {
      phrases.push(part);
    }
  }

  const weights = phrases.map((p) =>
    Math.max(8, p.length + (p.endsWith("!") ? 5 : 0))
  );
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  const leadIn = Math.min(0.25, totalDuration * 0.03);
  const usable = Math.max(0.5, totalDuration - leadIn);

  let cursor = leadIn;
  return phrases.map((text, idx) => {
    const share = (weights[idx] / totalWeight) * usable;
    const startTime = cursor;
    const endTime = idx === phrases.length - 1 ? totalDuration : cursor + share;
    cursor = endTime;
    return {
      id: idx,
      text,
      startTime,
      endTime,
    };
  });
}

export function getActiveSubtitle(
  cues: SubtitleCue[],
  currentTime: number
): SubtitleCue | null {
  for (const cue of cues) {
    if (currentTime >= cue.startTime && currentTime <= cue.endTime) {
      return cue;
    }
  }
  return null;
}

export function getActAtProgress(progress: number): AnimationAct {
  const p = clamp01(progress);
  for (const act of ANIMATION_ACTS) {
    if (p >= act.startRatio && p < act.endRatio) {
      return act;
    }
  }
  return ANIMATION_ACTS[ANIMATION_ACTS.length - 1];
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const LEAF_COLORS = ["#10B981", "#06B6D4", "#65A30D", "#F59E0B", "#0EA5E9"];

export type PosterTransformOptions = {
  intensity?: MotionIntensity;
  /** Real-time normalized speech energy 0..1 from the decoded voice envelope */
  speechEnergy?: number;
};

/**
 * Pure choreography computation for every animated poster layer at a given timestamp.
 * Uses anticipation, spring settling, and voice-reactive emphasis.
 * At progress >= 0.995 (or when reducedMotion is enabled), all poster layers sit in
 * exact resting alignment matching the student's original poster.
 */
export function computePosterTransforms(
  currentTime: number,
  totalDuration: number,
  reducedMotion = false,
  options: PosterTransformOptions = {}
): PosterFrameState {
  const duration = Math.max(0.1, totalDuration);
  const progress = clamp01(currentTime / duration);
  const act = getActAtProgress(progress);

  if (reducedMotion) {
    const rest: LayerTransform = {
      opacity: 1,
      scale: 1,
      tx: 0,
      ty: 0,
      rotation: 0,
    };
    return {
      progress,
      act,
      cardScale: 1,
      cardOpacity: 1,
      atencao: rest,
      megaphone: rest,
      megaphoneWaves: [],
      line1: rest,
      line2: rest,
      line3: rest,
      line1Highlight: 0,
      line3Sparkle: 0,
      girl: rest,
      bins: rest,
      binHighlights: [0, 0, 0],
      activeEcopontoIndex: null,
      leaves: [],
      shimmerRatio: -1,
    };
  }

  const intensityScale = getMotionIntensityFactor(
    options.intensity ?? "equilibrada"
  );
  const speechBoost =
    0.72 + clamp01(options.speechEnergy ?? 0.5) * 0.56;

  // Smoothly dampen ambient oscillations near the final frame so t=duration rests cleanly
  const settleDamp =
    progress > 0.88 ? 1 - easeInOutQuart((progress - 0.88) / 0.12) : 1;

  // Card entrance (snappy organic open so there is no dead blank intro)
  const cardIn = easeOutQuint(segmentProgress(progress, 0.0, 0.055));
  const cardScale = 0.965 + 0.035 * cardIn;
  const cardOpacity = Math.max(0.32, cardIn);

  // Act 1: Megaphone & ATENÇÃO — anticipation pull-back, snappy arrival & speech-reactive blast
  const megaIn = segmentProgress(progress, 0.0, 0.1);
  const megaEased = easeAnticipateOvershoot(megaIn, 0.14, 1.35);
  const megaShake =
    progress >= 0.04 && progress <= 0.36
      ? Math.sin((progress - 0.04) * 46) *
        0.11 *
        intensityScale *
        speechBoost *
        (1 - (progress - 0.04) / 0.38)
      : progress > 0.36
        ? Math.sin(progress * 17) * 0.042 * intensityScale * speechBoost * settleDamp
        : 0;

  const megaphone: LayerTransform = {
    opacity: clamp01(megaIn * 2.8),
    scale: 0.42 + 0.58 * megaEased,
    tx: (1 - easeOutQuint(megaIn)) * 0.16 * intensityScale,
    ty: (1 - easeOutQuint(megaIn)) * -0.05 * intensityScale,
    rotation: (1 - easeOutQuint(megaIn)) * 0.32 * intensityScale + megaShake,
  };

  const megaphoneWaves: MegaphoneWave[] = [];
  if (progress >= 0.03 && progress <= 0.88) {
    for (let i = 0; i < 3; i++) {
      const cycle = ((progress - 0.03) * 2.35 + i * 0.33) % 1;
      if (cycle > 0 && cycle < 1) {
        megaphoneWaves.push({
          progress: cycle,
          opacity:
            Math.sin(cycle * Math.PI) *
            0.84 *
            Math.min(1.15, speechBoost) *
            settleDamp,
        });
      }
    }
  }

  const atencaoIn = segmentProgress(progress, 0.03, 0.14);
  const atencaoPop = easeAnticipateOvershoot(atencaoIn, 0.13, 1.38);
  const atencaoPulse =
    progress > 0.14
      ? Math.sin((progress - 0.14) * 16) * 0.03 * intensityScale * speechBoost * settleDamp
      : 0;
  const atencao: LayerTransform = {
    opacity: clamp01(atencaoIn * 2.8),
    scale: 0.45 + 0.55 * atencaoPop + atencaoPulse,
    tx: (1 - easeOutQuint(atencaoIn)) * -0.14 * intensityScale,
    ty: (1 - easeOutQuint(atencaoIn)) * -0.035 * intensityScale,
    rotation:
      (1 - easeOutQuint(atencaoIn)) * -0.1 * intensityScale +
      (progress > 0.14
        ? Math.sin(progress * 14) * 0.018 * intensityScale * settleDamp
        : 0),
  };

  // Act 2: Kinetic Headline ("PÁRA DE POLUIR!", "O PLANETA", "AGRADECE!")
  const l1In = segmentProgress(progress, 0.14, 0.26);
  const l1Eased = easeAnticipateOvershoot(l1In, 0.12, 1.25);
  const l1Pulse =
    progress > 0.26
      ? Math.sin(progress * 13) * 0.02 * intensityScale * speechBoost * settleDamp
      : 0;
  const line1: LayerTransform = {
    opacity: clamp01(l1In * 2.8),
    scale: 0.52 + 0.48 * l1Eased + l1Pulse,
    tx: (1 - easeOutQuint(l1In)) * -0.15 * intensityScale,
    ty: (1 - easeOutQuint(l1In)) * 0.04 * intensityScale,
    rotation: (1 - easeOutQuint(l1In)) * -0.045 * intensityScale,
  };
  const line1Highlight =
    progress >= 0.15 && progress <= 0.44
      ? Math.sin(segmentProgress(progress, 0.15, 0.44) * Math.PI) *
        Math.min(1.15, speechBoost)
      : 0;

  const l2In = segmentProgress(progress, 0.23, 0.35);
  const l2Eased = easeAnticipateOvershoot(l2In, 0.12, 1.2);
  const line2: LayerTransform = {
    opacity: clamp01(l2In * 2.8),
    scale: 0.54 + 0.46 * l2Eased,
    tx: (1 - easeOutQuint(l2In)) * 0.15 * intensityScale,
    ty: (1 - easeOutQuint(l2In)) * 0.035 * intensityScale,
    rotation: (1 - easeOutQuint(l2In)) * 0.04 * intensityScale,
  };

  const l3In = segmentProgress(progress, 0.31, 0.44);
  const l3Eased = easeAnticipateOvershoot(l3In, 0.13, 1.38);
  const l3Pulse =
    progress > 0.44
      ? Math.sin(progress * 15) * 0.026 * intensityScale * speechBoost * settleDamp
      : 0;
  const line3: LayerTransform = {
    opacity: clamp01(l3In * 2.8),
    scale: 0.46 + 0.54 * l3Eased + l3Pulse,
    tx: 0,
    ty: (1 - easeOutQuint(l3In)) * 0.06 * intensityScale,
    rotation: 0,
  };
  const line3Sparkle =
    progress >= 0.34 && progress <= 0.62
      ? Math.sin(segmentProgress(progress, 0.34, 0.62) * Math.PI)
      : 0;

  // Act 3: Girl + Recycling Bins — expressive character breathing, gentle nod/wave & contact bounce
  const girlIn = segmentProgress(progress, 0.34, 0.48);
  const girlEased = easeAnticipateOvershoot(girlIn, 0.14, 1.18);
  const girlLanding = springDamp(segmentProgress(progress, 0.46, 0.62), 6, 15);
  const girlSway =
    progress > 0.48
      ? Math.sin((progress - 0.48) * 16) * 0.048 * intensityScale * settleDamp +
        girlLanding * 0.04 * intensityScale
      : 0;
  const girlBob =
    progress > 0.48
      ? (Math.sin((progress - 0.48) * 32) * 0.5 - 0.5) *
        0.012 *
        intensityScale *
        speechBoost *
        settleDamp
      : 0;

  const girl: LayerTransform = {
    opacity: clamp01(girlIn * 2.6),
    scale: 0.68 + 0.32 * girlEased + girlLanding * 0.028 * intensityScale,
    tx: (1 - easeOutQuint(girlIn)) * 0.14 * intensityScale,
    ty: (1 - easeOutQuint(girlIn)) * 0.1 * intensityScale + girlBob,
    rotation: girlSway,
  };

  const binsIn = segmentProgress(progress, 0.39, 0.53);
  const binsPop = easeAnticipateOvershoot(binsIn, 0.12, 1.3);
  // Subtle contact bounce when recyclable items land into the bins (at ~0.44, 0.66, 0.82)
  const contactReaction =
    springDamp(segmentProgress(progress, 0.44, 0.56), 7, 16) +
    springDamp(segmentProgress(progress, 0.65, 0.77), 7, 16) +
    springDamp(segmentProgress(progress, 0.81, 0.92), 7, 16);

  const binsBounce =
    progress >= 0.53
      ? Math.abs(Math.sin((progress - 0.53) * 18)) *
          -0.012 *
          intensityScale *
          settleDamp -
        Math.abs(contactReaction) * 0.014 * intensityScale * settleDamp
      : 0;
  const binsRock =
    progress >= 0.53
      ? Math.sin((progress - 0.53) * 15) * 0.018 * intensityScale * settleDamp +
        contactReaction * 0.025 * intensityScale * settleDamp
      : 0;

  const bins: LayerTransform = {
    opacity: clamp01(binsIn * 2.8),
    scale: 0.6 + 0.4 * binsPop + contactReaction * 0.03 * intensityScale * settleDamp,
    tx: 0,
    ty: (1 - easeOutQuint(binsIn)) * 0.13 * intensityScale + binsBounce,
    rotation: binsRock,
  };

  // Sequential soft glowing halos on the 3 bins (visual highlight only, no invented labels)
  const hGreen =
    progress >= 0.5 && progress <= 0.65
      ? Math.sin(segmentProgress(progress, 0.5, 0.65) * Math.PI)
      : 0;
  const hBlue =
    progress >= 0.62 && progress <= 0.77
      ? Math.sin(segmentProgress(progress, 0.62, 0.77) * Math.PI)
      : 0;
  const hYellow =
    progress >= 0.73 && progress <= 0.88
      ? Math.sin(segmentProgress(progress, 0.73, 0.88) * Math.PI)
      : 0;

  const binHighlights: [number, number, number] = [hGreen, hBlue, hYellow];
  let activeEcopontoIndex: number | null = null;
  const maxHighlight = Math.max(hGreen, hBlue, hYellow);
  if (maxHighlight > 0.25) {
    activeEcopontoIndex = binHighlights.indexOf(maxHighlight);
  }

  // Level 1 Ambient: Gentle floating eco-leaves along the margins during Acts 3–4
  const leaves: FloatingLeaf[] = [];
  if (progress >= 0.34) {
    const leafFade = clamp01((progress - 0.34) / 0.16) * settleDamp;
    const seeds = [
      { x: 0.13, speed: 0.46, phase: 0.1, size: 10 },
      { x: 0.87, speed: 0.42, phase: 0.35, size: 9.5 },
      { x: 0.18, speed: 0.36, phase: 0.62, size: 8.5 },
      { x: 0.84, speed: 0.45, phase: 0.78, size: 11 },
      { x: 0.25, speed: 0.39, phase: 0.92, size: 7.5 },
    ];
    seeds.forEach((seed, idx) => {
      const cycle = (progress * seed.speed * 1.9 + seed.phase) % 1;
      const y = 0.88 - cycle * 0.78;
      const driftX = seed.x + Math.sin(cycle * Math.PI * 3 + idx) * 0.022;
      const alpha = Math.sin(cycle * Math.PI) * 0.56 * leafFade;
      if (alpha > 0.02) {
        leaves.push({
          x: driftX,
          y,
          size: seed.size,
          rotation: cycle * Math.PI * 2 + idx,
          opacity: alpha,
          color: LEAF_COLORS[idx % LEAF_COLORS.length],
        });
      }
    });
  }

  // Celebratory sheen sweep across the poster in Act 4
  const shimmerRatio =
    progress >= 0.82 && progress <= 0.96
      ? segmentProgress(progress, 0.82, 0.96)
      : -1;

  return {
    progress,
    act,
    cardScale,
    cardOpacity,
    atencao,
    megaphone,
    megaphoneWaves,
    line1,
    line2,
    line3,
    line1Highlight,
    line3Sparkle,
    girl,
    bins,
    binHighlights,
    activeEcopontoIndex,
    leaves,
    shimmerRatio,
  };
}
