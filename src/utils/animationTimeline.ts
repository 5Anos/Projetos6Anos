import { ANIMATION_ACTS, type AnimationAct } from "../data/presets";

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
  if (!clean) return 8.0;
  // PT-PT expressive awareness narration averages ~14.5 chars/sec + pause cushion
  const raw = clean.length / 14.5 + 1.4;
  return Math.round(Math.max(6.0, Math.min(28.0, raw)) * 10) / 10;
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

  // Merge very short fragments (like "Atenção!") only if needed, keep punchy openings separate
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

  const weights = phrases.map((p) => Math.max(8, p.length + (p.endsWith("!") ? 5 : 0)));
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

/**
 * Pure choreography computation for every animated poster layer at a given timestamp.
 * At progress >= 0.995 (or when reducedMotion is enabled), all poster layers sit in
 * exact resting alignment matching the user's original poster.
 */
export function computePosterTransforms(
  currentTime: number,
  totalDuration: number,
  reducedMotion = false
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

  // Smoothly dampen ambient oscillations near the final frame so t=duration rests cleanly
  const settleDamp = progress > 0.9 ? 1 - easeInOutSine((progress - 0.9) / 0.1) : 1;

  // Card entrance (fast, snappy open so there is no dead blank intro)
  const cardIn = easeOutCubic(segmentProgress(progress, 0.0, 0.045));
  const cardScale = 0.96 + 0.04 * cardIn;
  const cardOpacity = Math.max(0.25, cardIn);

  // Act 1: Megaphone & ATENÇÃO (0.00..0.16) — bold entrance & continuous lively blast
  const megaIn = segmentProgress(progress, 0.0, 0.09);
  const megaEased = easeOutBack(megaIn, 1.55);
  const megaShake =
    progress >= 0.03 && progress <= 0.36
      ? Math.sin((progress - 0.03) * 54) * 0.16 * (1 - (progress - 0.03) / 0.38)
      : progress > 0.36
        ? Math.sin(progress * 22) * 0.065 * settleDamp
        : 0;

  const megaphone: LayerTransform = {
    opacity: clamp01(megaIn * 2.8),
    scale: 0.35 + 0.65 * megaEased,
    tx: (1 - easeOutCubic(megaIn)) * 0.18,
    ty: (1 - easeOutCubic(megaIn)) * -0.06,
    rotation: (1 - easeOutCubic(megaIn)) * 0.38 + megaShake,
  };

  const megaphoneWaves: MegaphoneWave[] = [];
  if (progress >= 0.03 && progress <= 0.88) {
    for (let i = 0; i < 3; i++) {
      const cycle = ((progress - 0.03) * 2.6 + i * 0.33) % 1;
      if (cycle > 0 && cycle < 1) {
        megaphoneWaves.push({
          progress: cycle,
          opacity: Math.sin(cycle * Math.PI) * 0.92 * settleDamp,
        });
      }
    }
  }

  const atencaoIn = segmentProgress(progress, 0.03, 0.13);
  const atencaoPop = easeOutBack(atencaoIn, 1.6);
  const atencaoPulse =
    progress > 0.13 ? Math.sin((progress - 0.13) * 22) * 0.045 * settleDamp : 0;
  const atencao: LayerTransform = {
    opacity: clamp01(atencaoIn * 2.8),
    scale: 0.38 + 0.62 * atencaoPop + atencaoPulse,
    tx: (1 - easeOutCubic(atencaoIn)) * -0.16,
    ty: (1 - easeOutCubic(atencaoIn)) * -0.04,
    rotation:
      (1 - easeOutCubic(atencaoIn)) * -0.14 +
      (progress > 0.13 ? Math.sin(progress * 18) * 0.025 * settleDamp : 0),
  };

  // Act 2: Kinetic Headline ("PÁRA DE POLUIR!", "O PLANETA", "AGRADECE!")
  const l1In = segmentProgress(progress, 0.13, 0.24);
  const l1Eased = easeOutBack(l1In, 1.45);
  const l1Pulse = progress > 0.24 ? Math.sin(progress * 16) * 0.028 * settleDamp : 0;
  const line1: LayerTransform = {
    opacity: clamp01(l1In * 2.8),
    scale: 0.45 + 0.55 * l1Eased + l1Pulse,
    tx: (1 - easeOutCubic(l1In)) * -0.18,
    ty: (1 - easeOutCubic(l1In)) * 0.05,
    rotation: (1 - easeOutCubic(l1In)) * -0.06,
  };
  const line1Highlight =
    progress >= 0.14 && progress <= 0.4
      ? Math.sin(segmentProgress(progress, 0.14, 0.4) * Math.PI)
      : 0;

  const l2In = segmentProgress(progress, 0.21, 0.32);
  const l2Eased = easeOutBack(l2In, 1.35);
  const line2: LayerTransform = {
    opacity: clamp01(l2In * 2.8),
    scale: 0.48 + 0.52 * l2Eased,
    tx: (1 - easeOutCubic(l2In)) * 0.18,
    ty: (1 - easeOutCubic(l2In)) * 0.04,
    rotation: (1 - easeOutCubic(l2In)) * 0.05,
  };

  const l3In = segmentProgress(progress, 0.29, 0.41);
  const l3Eased = easeOutBack(l3In, 1.6);
  const l3Pulse = progress > 0.41 ? Math.sin(progress * 20) * 0.036 * settleDamp : 0;
  const line3: LayerTransform = {
    opacity: clamp01(l3In * 2.8),
    scale: 0.4 + 0.6 * l3Eased + l3Pulse,
    tx: 0,
    ty: (1 - easeOutCubic(l3In)) * 0.07,
    rotation: 0,
  };
  const line3Sparkle =
    progress >= 0.32 && progress <= 0.58
      ? Math.sin(segmentProgress(progress, 0.32, 0.58) * Math.PI)
      : 0;

  // Act 3: Girl + Recycling Bins — expressive entry & continuous joyful motion
  const girlIn = segmentProgress(progress, 0.35, 0.47);
  const girlEased = easeOutBack(girlIn, 1.2);
  const girlSway =
    progress > 0.47 ? Math.sin((progress - 0.47) * 24) * 0.065 * settleDamp : 0;
  const girlBob =
    progress > 0.47 ? Math.abs(Math.sin((progress - 0.47) * 24)) * -0.015 * settleDamp : 0;

  const girl: LayerTransform = {
    opacity: clamp01(girlIn * 2.6),
    scale: 0.62 + 0.38 * girlEased,
    tx: (1 - easeOutCubic(girlIn)) * 0.18,
    ty: (1 - easeOutCubic(girlIn)) * 0.12 + girlBob,
    rotation: girlSway,
  };

  const binsIn = segmentProgress(progress, 0.4, 0.52);
  const binsPop = easeOutBack(binsIn, 1.5);
  const binsBounce =
    progress >= 0.52
      ? Math.abs(Math.sin((progress - 0.52) * 26)) * -0.02 * settleDamp
      : 0;
  const binsRock =
    progress >= 0.52 ? Math.sin((progress - 0.52) * 20) * 0.025 * settleDamp : 0;
  const bins: LayerTransform = {
    opacity: clamp01(binsIn * 2.8),
    scale: 0.55 + 0.45 * binsPop,
    tx: 0,
    ty: (1 - easeOutCubic(binsIn)) * 0.16 + binsBounce,
    rotation: binsRock,
  };

  // Sequential ecoponto highlight rings (Green -> Blue -> Yellow)
  const hGreen =
    progress >= 0.52 && progress <= 0.66
      ? Math.sin(segmentProgress(progress, 0.52, 0.66) * Math.PI)
      : 0;
  const hBlue =
    progress >= 0.62 && progress <= 0.76
      ? Math.sin(segmentProgress(progress, 0.62, 0.76) * Math.PI)
      : 0;
  const hYellow =
    progress >= 0.72 && progress <= 0.87
      ? Math.sin(segmentProgress(progress, 0.72, 0.87) * Math.PI)
      : 0;

  const binHighlights: [number, number, number] = [hGreen, hBlue, hYellow];
  let activeEcopontoIndex: number | null = null;
  const maxHighlight = Math.max(hGreen, hBlue, hYellow);
  if (maxHighlight > 0.25) {
    activeEcopontoIndex = binHighlights.indexOf(maxHighlight);
  }

  // Gentle floating eco-leaves along the margins during Acts 3–4
  const leaves: FloatingLeaf[] = [];
  if (progress >= 0.38) {
    const leafFade = clamp01((progress - 0.38) / 0.15) * settleDamp;
    const seeds = [
      { x: 0.14, speed: 0.52, phase: 0.1, size: 11 },
      { x: 0.87, speed: 0.45, phase: 0.35, size: 10 },
      { x: 0.19, speed: 0.38, phase: 0.62, size: 9 },
      { x: 0.84, speed: 0.48, phase: 0.78, size: 12 },
      { x: 0.26, speed: 0.41, phase: 0.92, size: 8 },
    ];
    seeds.forEach((seed, idx) => {
      const cycle = (progress * seed.speed * 2.1 + seed.phase) % 1;
      const y = 0.88 - cycle * 0.78;
      const driftX = seed.x + Math.sin(cycle * Math.PI * 3 + idx) * 0.022;
      const alpha = Math.sin(cycle * Math.PI) * 0.65 * leafFade;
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
    progress >= 0.84 && progress <= 0.97
      ? segmentProgress(progress, 0.84, 0.97)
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
