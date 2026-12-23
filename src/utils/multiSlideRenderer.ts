import type { VideoSlideConfig } from "../data/videoSlides";
import {
  computePosterTransforms,
  easeInOutQuart,
  type MotionIntensity,
  type SubtitleCue,
} from "./animationTimeline";
import {
  sampleSpeechEnergy,
  type SpeechAudioProfile,
} from "./audioSplit";
import {
  drawAcousticPulseWaves,
  drawCelebrationConfetti,
  drawCheckmarkPop,
  drawEcoButterfly,
  drawFloatingHeartsAndLeaves,
  drawFloatingPollenParticles,
  drawFlyingRecyclableArc,
  drawFocalSpotlight,
  drawGrowingSprout,
  drawImpactBurst,
  drawKineticTitleSweep,
  drawPaperAirplane,
  drawSpinningRecycleEmblem,
  drawSunburstRays,
  renderSlideTransition,
} from "./ecoMotionEffects";
import {
  computeGenericSlideMotion,
  computeZonesChoreography,
  getMotionIntensityFactor,
  type ActiveSequenceState,
} from "./multiSlideTimeline";
import {
  buildKineticPosterLayers,
  type KineticPosterLayers,
} from "./posterBands";
import { renderPosterFrame } from "./posterCanvasRenderer";
import type { PosterAssets } from "./posterSprites";

export type LoadedSlideAsset = {
  config: VideoSlideConfig;
  image: HTMLImageElement;
  /** Exact sampled corner background color for seamless framing/zoned reveals */
  sampledBgColor: string;
  /** Dedicated 7-sprite layer pack for Slide 1 of Turma 6.º A */
  poster1Assets?: PosterAssets;
  /** Auto-detected multi-band layers for kinetic posters so every poster animates part-by-part */
  kineticLayers?: KineticPosterLayers;
};

function sampleDominantBorderColor(
  img: HTMLImageElement,
  fallback: string
): string {
  try {
    const sample = document.createElement("canvas");
    sample.width = 64;
    sample.height = 64;
    const sctx = sample.getContext("2d");
    if (!sctx) return fallback;
    sctx.drawImage(img, 0, 0, 64, 64);
    const data = sctx.getImageData(0, 0, 64, 64).data;

    const coords: Array<[number, number]> = [
      [3, 3],
      [60, 3],
      [3, 60],
      [60, 60],
    ];
    const pixels = coords.map(([x, y]) => {
      const i = (y * 64 + x) * 4;
      return [data[i], data[i + 1], data[i + 2]] as [number, number, number];
    });

    const avgR = Math.round(pixels.reduce((s, p) => s + p[0], 0) / pixels.length);
    const avgG = Math.round(pixels.reduce((s, p) => s + p[1], 0) / pixels.length);
    const avgB = Math.round(pixels.reduce((s, p) => s + p[2], 0) / pixels.length);

    const maxDiff = Math.max(
      ...pixels.map(
        (p) =>
          Math.abs(p[0] - avgR) + Math.abs(p[1] - avgG) + Math.abs(p[2] - avgB)
      )
    );
    if (maxDiff > 75) {
      return fallback;
    }
    return `rgb(${avgR}, ${avgG}, ${avgB})`;
  } catch {
    return fallback;
  }
}

function hashSlideId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function createLoadedSlideAsset(
  config: VideoSlideConfig,
  image: HTMLImageElement,
  poster1Assets?: PosterAssets
): LoadedSlideAsset {
  const sampledBgColor =
    config.animationMode === "zoned"
      ? sampleDominantBorderColor(image, config.bgColor)
      : config.bgColor;
  const kineticLayers =
    config.animationMode === "kinetic"
      ? buildKineticPosterLayers(image, sampledBgColor, hashSlideId(config.id))
      : undefined;
  return {
    config,
    image,
    sampledBgColor,
    poster1Assets,
    kineticLayers,
  };
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.02 || radius <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.28;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function computeContainRect(
  srcW: number,
  srcH: number,
  destW: number,
  destH: number
) {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const scale = Math.min(destW / safeSrcW, destH / safeSrcH);
  const drawW = safeSrcW * scale;
  const drawH = safeSrcH * scale;
  return {
    x: (destW - drawW) / 2,
    y: (destH - drawH) / 2,
    w: drawW,
    h: drawH,
  };
}

/**
 * Renders bespoke, continuous 2D character/object motion graphics tailored to each
 * student poster across Turma 6.º A (11), Turma 6.º B (9), and Turma 6.º D (13).
 */
function renderSlideStoryEffects(
  ctx: CanvasRenderingContext2D,
  slideId: string,
  p: number, // 0..1 local progress
  w: number,
  h: number
) {
  switch (slideId) {
    /* ============================ TURMA 6.º A ============================ */
    case "6a-01-atencao": {
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.14,
        startY: h * 0.44,
        endX: w * 0.3,
        endY: h * 0.62,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.24,
        endAt: 0.52,
        burstColor: "#2563EB",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.86,
        startY: h * 0.44,
        endX: w * 0.5,
        endY: h * 0.62,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.46,
        endAt: 0.74,
        burstColor: "#16A34A",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.84,
        startY: h * 0.52,
        endX: w * 0.7,
        endY: h * 0.62,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.64,
        endAt: 0.9,
        burstColor: "#F59E0B",
        size: 42,
      });
      break;
    }

    case "6a-02-bernardo-guilherme": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.36,
        w * 0.26,
        p * Math.PI * 2,
        "#16A34A",
        0.12
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.14,
        startY: h * 0.54,
        endX: w * 0.2,
        endY: h * 0.72,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.4,
        endAt: 0.64,
        burstColor: "#22C55E",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.5,
        startY: h * 0.52,
        endX: w * 0.5,
        endY: h * 0.72,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.54,
        endAt: 0.78,
        burstColor: "#FACC15",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "box",
        startX: w * 0.86,
        startY: h * 0.54,
        endX: w * 0.8,
        endY: h * 0.72,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.66,
        endAt: 0.92,
        burstColor: "#EF4444",
        size: 42,
      });
      break;
    }

    case "6a-03-anita-matias": {
      drawCheckmarkPop(ctx, w * 0.48, h * 0.46, p, 0.34, "#15803D", 16);
      drawCheckmarkPop(ctx, w * 0.48, h * 0.53, p, 0.48, "#15803D", 16);
      drawCheckmarkPop(ctx, w * 0.48, h * 0.61, p, 0.62, "#15803D", 16);
      drawEcoButterfly(
        ctx,
        w * (0.28 + p * 0.58),
        h * (0.2 + Math.sin(p * Math.PI * 3.5) * 0.045),
        p * 2.8,
        "#EA580C",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.24,
        startY: h * 0.4,
        endX: w * 0.72,
        endY: h * 0.34,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.28,
        endAt: 0.66,
        burstColor: "#15803D",
        size: 40,
      });
      break;
    }

    case "6a-04-meio-ambiente": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.52,
        w * 0.32,
        p * Math.PI * 1.4,
        "#22C55E",
        0.12
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "trash",
        startX: w * 0.56,
        startY: h * 0.44,
        endX: w * 0.36,
        endY: h * 0.62,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.24,
        endAt: 0.56,
        burstColor: "#16A34A",
        size: 44,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.64,
        startY: h * 0.42,
        endX: w * 0.36,
        endY: h * 0.62,
        peakLift: h * 0.12,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#22C55E",
        size: 42,
      });
      break;
    }

    case "6a-05-reciclagem-papel": {
      drawPaperAirplane(ctx, w, h, p, {
        startX: -0.05,
        startY: 0.26,
        endX: 1.05,
        endY: 0.18,
        arcY: 0.07,
        phaseOffset: 0.04,
        color: "#FFFFFF",
        size: 38,
      });
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.52,
        w * 0.24,
        p * Math.PI * 2.2,
        "#FFFFFF",
        0.16
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "box",
        startX: w * 0.16,
        startY: h * 0.72,
        endX: w * 0.5,
        endY: h * 0.48,
        peakLift: h * 0.12,
        progress: p,
        startAt: 0.3,
        endAt: 0.74,
        burstColor: "#FDE047",
        size: 44,
      });
      break;
    }

    case "6a-06-vamos-reciclar": {
      drawCheckmarkPop(ctx, w * 0.14, h * 0.42, p, 0.22, "#FACC15", 18);
      drawCheckmarkPop(ctx, w * 0.88, h * 0.58, p, 0.44, "#FACC15", 18);
      drawCheckmarkPop(ctx, w * 0.14, h * 0.74, p, 0.64, "#22D3EE", 18);
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.16,
        startY: h * 0.58,
        endX: w * 0.5,
        endY: h * 0.24,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.28,
        endAt: 0.72,
        burstColor: "#38BDF8",
        size: 44,
      });
      break;
    }

    case "6a-07-vidrao": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.42,
        w * 0.24,
        p * Math.PI * 2.6,
        "#16A34A",
        0.15
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.16,
        startY: h * 0.26,
        endX: w * 0.5,
        endY: h * 0.34,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.24,
        endAt: 0.58,
        burstColor: "#16A34A",
        size: 46,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.84,
        startY: h * 0.26,
        endX: w * 0.5,
        endY: h * 0.34,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#22C55E",
        size: 46,
      });
      break;
    }

    case "6a-08-ecoponto-azul": {
      drawPaperAirplane(ctx, w, h, p, {
        startX: -0.05,
        startY: 0.3,
        endX: 1.05,
        endY: 0.2,
        arcY: 0.06,
        phaseOffset: 0.05,
        color: "#FFFFFF",
        size: 36,
      });
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.52,
        h * 0.45,
        w * 0.18,
        p * Math.PI * 2.6,
        "#38BDF8",
        0.24
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.16,
        startY: h * 0.72,
        endX: w * 0.52,
        endY: h * 0.45,
        peakLift: h * 0.12,
        progress: p,
        startAt: 0.26,
        endAt: 0.68,
        burstColor: "#93C5FD",
        size: 44,
      });
      break;
    }

    case "6a-09-missao-reciclagem": {
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.2,
        startY: h * 0.32,
        endX: w * 0.5,
        endY: h * 0.46,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.22,
        endAt: 0.48,
        burstColor: "#2563EB",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.14,
        startY: h * 0.5,
        endX: w * 0.28,
        endY: h * 0.64,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.42,
        endAt: 0.68,
        burstColor: "#16A34A",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.86,
        startY: h * 0.5,
        endX: w * 0.72,
        endY: h * 0.64,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.6,
        endAt: 0.88,
        burstColor: "#F59E0B",
        size: 40,
      });
      break;
    }

    case "6a-10-angelina-madalena": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.48,
        w * 0.34,
        p * Math.PI * 1.2,
        "#22C55E",
        0.13
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.5, h * 0.46, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.34 + Math.sin(p * Math.PI * 3.5) * 0.05),
        p * 2.8,
        "#2563EB",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      break;
    }

    case "6a-11-sem-poluicao": {
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.16,
        startY: h * 0.36,
        endX: w * 0.28,
        endY: h * 0.48,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.2,
        endAt: 0.52,
        burstColor: "#16A34A",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.84,
        startY: h * 0.36,
        endX: w * 0.44,
        endY: h * 0.48,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.44,
        endAt: 0.76,
        burstColor: "#FACC15",
        size: 42,
      });
      drawEcoButterfly(
        ctx,
        w * (0.86 - p * 0.72),
        h * (0.24 - Math.sin(p * Math.PI * 3.5) * 0.045),
        p * 2.8,
        "#FDE047",
        21,
        Math.sin(p * Math.PI) * 0.95
      );
      drawCelebrationConfetti(ctx, w, h, p);
      break;
    }

    /* ============================ TURMA 6.º B ============================ */
    case "6b-01-segunda-casa": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.44,
        h * 0.44,
        w * 0.16,
        p * Math.PI * 2.4,
        "#22C55E",
        0.2
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.44, h * 0.46, p, w, h);
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.52,
        startY: h * 0.56,
        endX: w * 0.76,
        endY: h * 0.62,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.3,
        endAt: 0.72,
        burstColor: "#16A34A",
        size: 42,
      });
      break;
    }

    case "6b-02-escola-limpa": {
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.42 + Math.sin(p * Math.PI * 3.5) * 0.05),
        p * 2.6,
        "#EA580C",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.18,
        startY: h * 0.76,
        endX: w * 0.5,
        endY: h * 0.58,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.24,
        endAt: 0.62,
        burstColor: "#15803D",
        size: 44,
      });
      drawFloatingHeartsAndLeaves(ctx, w * 0.54, h * 0.58, p, w, h);
      break;
    }

    case "6b-03-deixa-a-tua-marca": {
      drawCheckmarkPop(ctx, w * 0.12, h * 0.45, p, 0.24, "#16A34A", 18);
      drawCheckmarkPop(ctx, w * 0.12, h * 0.62, p, 0.46, "#16A34A", 18);
      drawFlyingRecyclableArc(ctx, {
        kind: "trash",
        startX: w * 0.74,
        startY: h * 0.5,
        endX: w * 0.72,
        endY: h * 0.7,
        peakLift: h * 0.07,
        progress: p,
        startAt: 0.22,
        endAt: 0.56,
        burstColor: "#0EA5E9",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.78,
        startY: h * 0.48,
        endX: w * 0.72,
        endY: h * 0.7,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#16A34A",
        size: 40,
      });
      break;
    }

    case "6b-04-caixote-nao-morde": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.74,
        w * 0.34,
        p * Math.PI * 1.4,
        "#FDE047",
        0.15
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.2,
        startY: h * 0.52,
        endX: w * 0.5,
        endY: h * 0.68,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.2,
        endAt: 0.54,
        burstColor: "#FFFFFF",
        size: 46,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.82,
        startY: h * 0.5,
        endX: w * 0.5,
        endY: h * 0.68,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.52,
        endAt: 0.88,
        burstColor: "#FDE047",
        size: 46,
      });
      break;
    }

    case "6b-05-67-dias": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.66,
        w * 0.3,
        p * Math.PI * 1.3,
        "#22C55E",
        0.13
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.16,
        startY: h * 0.34,
        endX: w * 0.26,
        endY: h * 0.44,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.24,
        endAt: 0.56,
        burstColor: "#16A34A",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.86,
        startY: h * 0.34,
        endX: w * 0.8,
        endY: h * 0.44,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.5,
        endAt: 0.86,
        burstColor: "#22C55E",
        size: 42,
      });
      break;
    }

    case "6b-06-cuida-da-escola": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.44,
        w * 0.28,
        p * Math.PI * 2.2,
        "#16A34A",
        0.14
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.22,
        startY: h * 0.58,
        endX: w * 0.27,
        endY: h * 0.76,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.34,
        endAt: 0.58,
        burstColor: "#2563EB",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.54,
        startY: h * 0.58,
        endX: w * 0.55,
        endY: h * 0.76,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.48,
        endAt: 0.72,
        burstColor: "#16A34A",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.84,
        startY: h * 0.58,
        endX: w * 0.85,
        endY: h * 0.76,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.62,
        endAt: 0.88,
        burstColor: "#FACC15",
        size: 40,
      });
      break;
    }

    case "6b-07-plastico-nao-no-chao": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.74,
        h * 0.76,
        w * 0.16,
        p * Math.PI * 2.6,
        "#FFFFFF",
        0.22
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.34,
        startY: h * 0.66,
        endX: w * 0.74,
        endY: h * 0.62,
        peakLift: h * 0.14,
        progress: p,
        startAt: 0.24,
        endAt: 0.58,
        burstColor: "#FACC15",
        size: 46,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.28,
        startY: h * 0.72,
        endX: w * 0.74,
        endY: h * 0.62,
        peakLift: h * 0.15,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#FFFFFF",
        size: 44,
      });
      break;
    }

    case "6b-08-mudanca-comeca-em-nos": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.4,
        w * 0.36,
        p * Math.PI * 1.4,
        "#FDE047",
        0.15
      );
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.38,
        w * 0.24,
        p * Math.PI * 2.2,
        "#FFFFFF",
        0.16
      );
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.56 + Math.sin(p * Math.PI * 3.5) * 0.05),
        p * 2.8,
        "#FDE047",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      break;
    }

    case "6b-09-futuro-amanha": {
      drawSunburstRays(
        ctx,
        w * 0.72,
        h * 0.68,
        w * 0.34,
        p * Math.PI * 1.2,
        "#22C55E",
        0.12
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.72, h * 0.62, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.48 + Math.sin(p * Math.PI * 4) * 0.05),
        p * 2.8,
        "#16A34A",
        21,
        Math.sin(p * Math.PI) * 0.95
      );
      drawCelebrationConfetti(ctx, w, h, p);
      break;
    }

    /* ============================ TURMA 6.º D ============================ */
    case "6d-01-projeto-reciclar": {
      drawPaperAirplane(ctx, w, h, p, {
        startX: -0.05,
        startY: 0.22,
        endX: 1.05,
        endY: 0.14,
        arcY: 0.06,
        phaseOffset: 0.04,
        color: "#FFFFFF",
        size: 36,
      });
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.2,
        h * 0.83,
        w * 0.18,
        p * Math.PI * 2.4,
        "#93C5FD",
        0.2
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "box",
        startX: w * 0.86,
        startY: h * 0.36,
        endX: w * 0.44,
        endY: h * 0.3,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.22,
        endAt: 0.56,
        burstColor: "#38BDF8",
        size: 44,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.14,
        startY: h * 0.42,
        endX: w * 0.44,
        endY: h * 0.3,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.54,
        endAt: 0.86,
        burstColor: "#93C5FD",
        size: 44,
      });
      break;
    }

    case "6d-02-reciclagem-tres-ecopontos": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.34,
        w * 0.2,
        p * Math.PI * 2.2,
        "#16A34A",
        0.11
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.12,
        startY: h * 0.42,
        endX: w * 0.18,
        endY: h * 0.68,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.24,
        endAt: 0.5,
        burstColor: "#16A34A",
        size: 44,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "box",
        startX: w * 0.5,
        startY: h * 0.38,
        endX: w * 0.5,
        endY: h * 0.68,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.44,
        endAt: 0.7,
        burstColor: "#2563EB",
        size: 44,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.88,
        startY: h * 0.42,
        endX: w * 0.82,
        endY: h * 0.68,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.64,
        endAt: 0.9,
        burstColor: "#F59E0B",
        size: 44,
      });
      break;
    }

    case "6d-03-vamos-reciclar-juntos": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.85,
        h * 0.1,
        w * 0.12,
        p * Math.PI * 2.8,
        "#BEF264",
        0.24
      );
      drawCheckmarkPop(ctx, w * 0.51, h * 0.56, p, 0.26, "#FACC15", 17);
      drawCheckmarkPop(ctx, w * 0.51, h * 0.65, p, 0.44, "#22C55E", 17);
      drawCheckmarkPop(ctx, w * 0.51, h * 0.74, p, 0.62, "#38BDF8", 17);
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.14,
        startY: h * 0.46,
        endX: w * 0.18,
        endY: h * 0.34,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.32,
        endAt: 0.66,
        burstColor: "#FACC15",
        size: 40,
      });
      break;
    }

    case "6d-04-capivara-reciclagem": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.62,
        w * 0.34,
        p * Math.PI * 1.2,
        "#86EFAC",
        0.13
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.5, h * 0.62, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.44 + Math.sin(p * Math.PI * 3.5) * 0.05),
        p * 2.6,
        "#38BDF8",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.58,
        startY: h * 0.24,
        endX: w * 0.82,
        endY: h * 0.2,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.2,
        endAt: 0.54,
        burstColor: "#FACC15",
        size: 40,
      });
      break;
    }

    case "6d-05-reciclar-faz-a-diferenca": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.48,
        h * 0.74,
        w * 0.24,
        p * Math.PI * 2.2,
        "#16A34A",
        0.18
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.14,
        startY: h * 0.62,
        endX: w * 0.5,
        endY: h * 0.74,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.24,
        endAt: 0.6,
        burstColor: "#22C55E",
        size: 44,
      });
      drawEcoButterfly(
        ctx,
        w * (0.86 - p * 0.7),
        h * (0.52 - Math.sin(p * Math.PI * 3) * 0.05),
        p * 2.6,
        "#65A30D",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      break;
    }

    case "6d-06-missao-escola-limpa": {
      drawSunburstRays(
        ctx,
        w * 0.7,
        h * 0.7,
        w * 0.32,
        p * Math.PI * 1.4,
        "#FACC15",
        0.14
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.26,
        startY: h * 0.62,
        endX: w * 0.7,
        endY: h * 0.56,
        peakLift: h * 0.14,
        progress: p,
        startAt: 0.2,
        endAt: 0.54,
        burstColor: "#FACC15",
        size: 46,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "trash",
        startX: w * 0.28,
        startY: h * 0.58,
        endX: w * 0.7,
        endY: h * 0.56,
        peakLift: h * 0.15,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#16A34A",
        size: 42,
      });
      break;
    }

    case "6d-07-cuidar-da-escola-planeta": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.23,
        w * 0.34,
        p * Math.PI * 1.2,
        "#F59E0B",
        0.11
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.5, h * 0.24, p, w, h);
      drawCheckmarkPop(ctx, w * 0.45, h * 0.47, p, 0.2, "#0284C7", 18);
      drawCheckmarkPop(ctx, w * 0.87, h * 0.47, p, 0.36, "#16A34A", 18);
      drawCheckmarkPop(ctx, w * 0.45, h * 0.7, p, 0.52, "#65A30D", 18);
      drawCheckmarkPop(ctx, w * 0.87, h * 0.7, p, 0.68, "#F59E0B", 18);
      break;
    }

    case "6d-08-missao-reciclar-vida": {
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.28 + Math.sin(p * Math.PI * 4) * 0.045),
        p * 2.8,
        "#F97316",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.18,
        startY: h * 0.7,
        endX: w * 0.45,
        endY: h * 0.88,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.26,
        endAt: 0.54,
        burstColor: "#FACC15",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.5,
        startY: h * 0.7,
        endX: w * 0.56,
        endY: h * 0.88,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.46,
        endAt: 0.74,
        burstColor: "#16A34A",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.82,
        startY: h * 0.7,
        endX: w * 0.34,
        endY: h * 0.88,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.64,
        endAt: 0.92,
        burstColor: "#0EA5E9",
        size: 40,
      });
      break;
    }

    case "6d-09-ecoponto-verde-vidro": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.26,
        h * 0.16,
        w * 0.13,
        p * Math.PI * 2.8,
        "#15803D",
        0.22
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.84,
        startY: h * 0.54,
        endX: w * 0.44,
        endY: h * 0.78,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.22,
        endAt: 0.56,
        burstColor: "#16A34A",
        size: 46,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.16,
        startY: h * 0.56,
        endX: w * 0.44,
        endY: h * 0.78,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#22C55E",
        size: 46,
      });
      break;
    }

    case "6d-10-regra-de-ouro-verde": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.94,
        w * 0.12,
        p * Math.PI * 2.6,
        "#86EFAC",
        0.24
      );
      drawCheckmarkPop(ctx, w * 0.36, h * 0.755, p, 0.34, "#15803D", 16);
      drawCheckmarkPop(ctx, w * 0.54, h * 0.81, p, 0.48, "#15803D", 16);
      drawCheckmarkPop(ctx, w * 0.44, h * 0.86, p, 0.62, "#15803D", 16);
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.84,
        startY: h * 0.36,
        endX: w * 0.5,
        endY: h * 0.92,
        peakLift: h * 0.12,
        progress: p,
        startAt: 0.46,
        endAt: 0.84,
        burstColor: "#22C55E",
        size: 44,
      });
      break;
    }

    case "6d-11-fernando-pessoa-amarelo": {
      drawFloatingHeartsAndLeaves(ctx, w * 0.5, h * 0.46, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.74),
        h * (0.44 + Math.sin(p * Math.PI * 3.5) * 0.05),
        p * 2.8,
        "#F59E0B",
        21,
        Math.sin(p * Math.PI) * 0.95
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.18,
        startY: h * 0.36,
        endX: w * 0.5,
        endY: h * 0.5,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.24,
        endAt: 0.58,
        burstColor: "#38BDF8",
        size: 44,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "box",
        startX: w * 0.84,
        startY: h * 0.38,
        endX: w * 0.56,
        endY: h * 0.52,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.56,
        endAt: 0.88,
        burstColor: "#F97316",
        size: 42,
      });
      break;
    }

    case "6d-12-escola-limpa-maos": {
      drawSunburstRays(
        ctx,
        w * 0.5,
        h * 0.62,
        w * 0.38,
        p * Math.PI * 1.1,
        "#38BDF8",
        0.11
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.5, h * 0.6, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.86 - p * 0.72),
        h * (0.36 - Math.sin(p * Math.PI * 3.5) * 0.05),
        p * 2.6,
        "#0284C7",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.16,
        startY: h * 0.44,
        endX: w * 0.39,
        endY: h * 0.6,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.26,
        endAt: 0.56,
        burstColor: "#16A34A",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.84,
        startY: h * 0.44,
        endX: w * 0.62,
        endY: h * 0.6,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.54,
        endAt: 0.86,
        burstColor: "#F59E0B",
        size: 40,
      });
      break;
    }

    case "6d-13-ecoponto-amarelo-final": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.68,
        h * 0.34,
        w * 0.22,
        p * Math.PI * 2.6,
        "#FFFFFF",
        0.26
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.48,
        startY: h * 0.46,
        endX: w * 0.82,
        endY: h * 0.76,
        peakLift: h * 0.11,
        progress: p,
        startAt: 0.22,
        endAt: 0.56,
        burstColor: "#FFFFFF",
        size: 46,
      });
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.74),
        h * (0.24 + Math.sin(p * Math.PI * 4) * 0.05),
        p * 2.8,
        "#0284C7",
        21,
        Math.sin(p * Math.PI) * 0.95
      );
      drawCelebrationConfetti(ctx, w, h, p);
      break;
    }

    /* ============================ TURMA 6.º E ============================ */
    case "6e-01-caixote-do-lixo": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.36,
        w * 0.16,
        p * Math.PI * 2.2,
        "#86EFAC",
        0.18
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.34,
        startY: h * 0.48,
        endX: w * 0.24,
        endY: h * 0.32,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.24,
        endAt: 0.56,
        burstColor: "#E77D55",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.64,
        startY: h * 0.46,
        endX: w * 0.76,
        endY: h * 0.32,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.52,
        endAt: 0.88,
        burstColor: "#F59E0B",
        size: 42,
      });
      break;
    }

    case "6e-02-consumo-consciente": {
      drawSunburstRays(
        ctx,
        w * 0.67,
        h * 0.38,
        w * 0.24,
        p * Math.PI * 1.6,
        "#F59E0B",
        0.16
      );
      drawCheckmarkPop(ctx, w * 0.67, h * 0.38, p, 0.34, "#16A34A", 20);
      drawFloatingHeartsAndLeaves(ctx, w * 0.46, h * 0.44, p, w, h);
      break;
    }

    case "6e-03-importancia-reciclagem": {
      drawSunburstRays(
        ctx,
        w * 0.82,
        h * 0.16,
        w * 0.24,
        p * Math.PI * 1.4,
        "#38BDF8",
        0.15
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.82, h * 0.18, p, w, h);
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.64,
        startY: h * 0.54,
        endX: w * 0.84,
        endY: h * 0.6,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.24,
        endAt: 0.58,
        burstColor: "#38BDF8",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.56,
        startY: h * 0.62,
        endX: w * 0.72,
        endY: h * 0.78,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#16A34A",
        size: 40,
      });
      break;
    }

    case "6e-04-cuidar-do-planeta": {
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.16 + Math.sin(p * Math.PI * 4) * 0.045),
        p * 2.8,
        "#F97316",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      drawCheckmarkPop(ctx, w * 0.37, h * 0.29, p, 0.2, "#0EA5E9", 15);
      drawCheckmarkPop(ctx, w * 0.89, h * 0.28, p, 0.36, "#F59E0B", 15);
      drawCheckmarkPop(ctx, w * 0.4, h * 0.57, p, 0.52, "#16A34A", 15);
      drawCheckmarkPop(ctx, w * 0.91, h * 0.54, p, 0.68, "#15803D", 15);
      drawFloatingHeartsAndLeaves(ctx, w * 0.5, h * 0.42, p, w, h);
      break;
    }

    case "6e-05-grupo-faustino": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.5,
        h * 0.24,
        w * 0.16,
        p * Math.PI * 2.4,
        "#16A34A",
        0.16
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.16,
        startY: h * 0.26,
        endX: w * 0.16,
        endY: h * 0.52,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.2,
        endAt: 0.44,
        burstColor: "#EF4444",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.4,
        startY: h * 0.24,
        endX: w * 0.4,
        endY: h * 0.52,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.36,
        endAt: 0.6,
        burstColor: "#2563EB",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.62,
        startY: h * 0.24,
        endX: w * 0.62,
        endY: h * 0.52,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.52,
        endAt: 0.76,
        burstColor: "#16A34A",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "box",
        startX: w * 0.84,
        startY: h * 0.26,
        endX: w * 0.84,
        endY: h * 0.52,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.66,
        endAt: 0.9,
        burstColor: "#F59E0B",
        size: 40,
      });
      break;
    }

    case "6e-06-desliga-computador": {
      drawSunburstRays(
        ctx,
        w * 0.85,
        h * 0.49,
        w * 0.24,
        p * Math.PI * 1.8,
        "#38BDF8",
        0.2
      );
      drawCheckmarkPop(ctx, w * 0.85, h * 0.49, p, 0.34, "#38BDF8", 20);
      drawSunburstRays(
        ctx,
        w * 0.35,
        h * 0.75,
        w * 0.2,
        -p * Math.PI * 1.5,
        "#EAB308",
        0.16
      );
      break;
    }

    case "6e-07-fechaste-bem-agua": {
      drawSunburstRays(
        ctx,
        w * 0.58,
        h * 0.61,
        w * 0.28,
        p * Math.PI * 1.3,
        "#38BDF8",
        0.15
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.44, h * 0.58, p, w, h);
      drawCheckmarkPop(ctx, w * 0.72, h * 0.32, p, 0.38, "#0284C7", 20);
      break;
    }

    case "6e-08-futuro-melhor": {
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.22,
        startY: h * 0.44,
        endX: w * 0.24,
        endY: h * 0.72,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.2,
        endAt: 0.48,
        burstColor: "#16A34A",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.52,
        startY: h * 0.46,
        endX: w * 0.6,
        endY: h * 0.72,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.4,
        endAt: 0.68,
        burstColor: "#2563EB",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.78,
        startY: h * 0.44,
        endX: w * 0.78,
        endY: h * 0.72,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.58,
        endAt: 0.86,
        burstColor: "#F59E0B",
        size: 42,
      });
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.24 + Math.sin(p * Math.PI * 4) * 0.045),
        p * 2.8,
        "#16A34A",
        21,
        Math.sin(p * Math.PI) * 0.95
      );
      drawCelebrationConfetti(ctx, w, h, p);
      break;
    }

    /* ============================ TURMA 6.º F ============================ */
    case "6f-01-cuidar-escola-importante": {
      drawSunburstRays(
        ctx,
        w * 0.51,
        h * 0.58,
        w * 0.3,
        p * Math.PI * 1.2,
        "#38BDF8",
        0.14
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.51, h * 0.58, p, w, h);
      drawCheckmarkPop(ctx, w * 0.22, h * 0.32, p, 0.24, "#16A34A", 15);
      drawCheckmarkPop(ctx, w * 0.82, h * 0.3, p, 0.44, "#0EA5E9", 15);
      drawCheckmarkPop(ctx, w * 0.72, h * 0.84, p, 0.64, "#15803D", 15);
      break;
    }

    case "6f-02-lixo-na-lixeira": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.17,
        h * 0.16,
        w * 0.16,
        p * Math.PI * 2.5,
        "#22C55E",
        0.2
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.1,
        startY: h * 0.42,
        endX: w * 0.2,
        endY: h * 0.63,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.22,
        endAt: 0.56,
        burstColor: "#0EA5E9",
        size: 38,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.86,
        startY: h * 0.34,
        endX: w * 0.5,
        endY: h * 0.48,
        peakLift: h * 0.1,
        progress: p,
        startAt: 0.52,
        endAt: 0.88,
        burstColor: "#FACC15",
        size: 42,
      });
      drawEcoButterfly(
        ctx,
        w * (0.16 + p * 0.68),
        h * (0.28 + Math.sin(p * Math.PI * 3.5) * 0.04),
        p * 2.6,
        "#FACC15",
        19,
        Math.sin(p * Math.PI) * 0.92
      );
      break;
    }

    case "6f-03-fazer-a-diferenca": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.48,
        h * 0.45,
        w * 0.28,
        p * Math.PI * 2.2,
        "#0284C7",
        0.16
      );
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.16 + Math.sin(p * Math.PI * 3.5) * 0.045),
        p * 2.8,
        "#F472B6",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.84,
        startY: h * 0.3,
        endX: w * 0.5,
        endY: h * 0.45,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.3,
        endAt: 0.68,
        burstColor: "#0284C7",
        size: 44,
      });
      break;
    }

    case "6f-04-atencao-vermelho": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.21,
        h * 0.515,
        w * 0.15,
        p * Math.PI * 2.6,
        "#16A34A",
        0.22
      );
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.64,
        startY: h * 0.48,
        endX: w * 0.8,
        endY: h * 0.63,
        peakLift: h * 0.08,
        progress: p,
        startAt: 0.24,
        endAt: 0.56,
        burstColor: "#EF4444",
        size: 40,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "trash",
        startX: w * 0.7,
        startY: h * 0.44,
        endX: w * 0.8,
        endY: h * 0.63,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.54,
        endAt: 0.88,
        burstColor: "#16A34A",
        size: 38,
      });
      break;
    }

    case "6f-05-fernando-pessoa-meio-ambiente": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.51,
        h * 0.43,
        w * 0.3,
        p * Math.PI * 2.1,
        "#16A34A",
        0.14
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.51, h * 0.43, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.86 - p * 0.72),
        h * (0.26 - Math.sin(p * Math.PI * 3.5) * 0.045),
        p * 2.7,
        "#22C55E",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      break;
    }

    case "6f-06-cuidar-da-vida": {
      drawSunburstRays(
        ctx,
        w * 0.48,
        h * 0.62,
        w * 0.32,
        p * Math.PI * 1.2,
        "#FACC15",
        0.16
      );
      drawFloatingHeartsAndLeaves(ctx, w * 0.49, h * 0.52, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.42 + Math.sin(p * Math.PI * 4) * 0.045),
        p * 2.8,
        "#0EA5E9",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      break;
    }

    case "6f-07-lixo-no-chao-nao": {
      drawSpinningRecycleEmblem(
        ctx,
        w * 0.52,
        h * 0.4,
        w * 0.25,
        p * Math.PI * 2.3,
        "#16A34A",
        0.16
      );
      drawCheckmarkPop(ctx, w * 0.875, h * 0.485, p, 0.32, "#22C55E", 20);
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.62,
        startY: h * 0.5,
        endX: w * 0.77,
        endY: h * 0.69,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.38,
        endAt: 0.78,
        burstColor: "#16A34A",
        size: 42,
      });
      break;
    }

    case "6f-08-reciclagem-mundo-limpo": {
      drawFlyingRecyclableArc(ctx, {
        kind: "box",
        startX: w * 0.32,
        startY: h * 0.44,
        endX: w * 0.43,
        endY: h * 0.58,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.22,
        endAt: 0.56,
        burstColor: "#16A34A",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.68,
        startY: h * 0.42,
        endX: w * 0.69,
        endY: h * 0.58,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.52,
        endAt: 0.88,
        burstColor: "#F43F5E",
        size: 42,
      });
      drawFloatingHeartsAndLeaves(ctx, w * 0.52, h * 0.48, p, w, h);
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.32 + Math.sin(p * Math.PI * 3.5) * 0.045),
        p * 2.6,
        "#65A30D",
        20,
        Math.sin(p * Math.PI) * 0.95
      );
      break;
    }

    case "6f-09-cuida-da-escola-final": {
      drawFlyingRecyclableArc(ctx, {
        kind: "glass",
        startX: w * 0.16,
        startY: h * 0.58,
        endX: w * 0.19,
        endY: h * 0.78,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.2,
        endAt: 0.48,
        burstColor: "#16A34A",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "plastic",
        startX: w * 0.45,
        startY: h * 0.58,
        endX: w * 0.45,
        endY: h * 0.78,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.4,
        endAt: 0.68,
        burstColor: "#FACC15",
        size: 42,
      });
      drawFlyingRecyclableArc(ctx, {
        kind: "paper",
        startX: w * 0.74,
        startY: h * 0.58,
        endX: w * 0.71,
        endY: h * 0.78,
        peakLift: h * 0.09,
        progress: p,
        startAt: 0.58,
        endAt: 0.86,
        burstColor: "#EF4444",
        size: 42,
      });
      drawEcoButterfly(
        ctx,
        w * (0.14 + p * 0.72),
        h * (0.36 + Math.sin(p * Math.PI * 4) * 0.045),
        p * 2.8,
        "#16A34A",
        21,
        Math.sin(p * Math.PI) * 0.95
      );
      drawCelebrationConfetti(ctx, w, h, p);
      break;
    }

    default:
      break;
  }
}

function renderSingleSlideToContext(
  ctx: CanvasRenderingContext2D,
  asset: LoadedSlideAsset,
  localTime: number,
  localDuration: number,
  reducedMotion: boolean,
  intensity: MotionIntensity = "equilibrada",
  speechProfile: SpeechAudioProfile | null = null
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const { config, image } = asset;

  // Slide 1 of Turma 6.º A uses its dedicated 7-sprite layer choreography
  if (config.animationMode === "poster1-sprites" && asset.poster1Assets) {
    const progress = localTime / Math.max(0.1, localDuration);
    const speechEnergy = sampleSpeechEnergy(speechProfile, progress);
    const frame = computePosterTransforms(localTime, localDuration, reducedMotion, {
      intensity,
      speechEnergy,
    });
    renderPosterFrame(ctx, asset.poster1Assets, frame, {
      viewMode: "animated",
      showSubtitles: false,
      activeSubtitle: null,
    });
    if (!reducedMotion) {
      drawFloatingPollenParticles(
        ctx,
        w,
        h,
        frame.progress,
        config.accentColors,
        0.65
      );
      renderSlideStoryEffects(ctx, config.id, frame.progress, w, h);
    }
    return;
  }

  const motion = computeGenericSlideMotion(
    config,
    localTime,
    localDuration,
    reducedMotion,
    { intensity, speechProfile }
  );

  ctx.clearRect(0, 0, w, h);

  // 1. Clean matched poster background fill with gentle living cinema gradient
  ctx.fillStyle = asset.sampledBgColor;
  ctx.fillRect(0, 0, w, h);

  if (config.animationMode === "kinetic" && !reducedMotion) {
    const stageBg = ctx.createLinearGradient(0, 0, w, h);
    stageBg.addColorStop(0, `${config.accentColors[0]}26`);
    stageBg.addColorStop(0.5, "rgba(255, 255, 255, 0.04)");
    stageBg.addColorStop(1, `${config.accentColors[1]}28`);
    ctx.fillStyle = stageBg;
    ctx.fillRect(0, 0, w, h);
  }

  const imgW = image.naturalWidth || image.width || w;
  const imgH = image.naturalHeight || image.height || h;
  const fit = computeContainRect(imgW, imgH, w, h);

  // 2. Render poster artwork with part-by-part zoned animation or floating cinema paper stage
  ctx.save();
  ctx.globalAlpha = motion.cardOpacity;
  ctx.translate(
    w / 2 + motion.cameraOffsetX * w,
    h / 2 + motion.cameraOffsetY * h
  );
  if (motion.cameraRotation !== 0) {
    ctx.rotate(motion.cameraRotation);
  }
  const totalScale = motion.cardScale * motion.cameraScale;
  ctx.scale(totalScale, totalScale);
  ctx.translate(-w / 2, -h / 2);

  if (
    config.animationMode === "zoned" &&
    config.zones &&
    config.zones.length > 0
  ) {
    config.zones.forEach((zone, idx) => {
      const zState = motion.zoneStates[idx];
      if (!zState || zState.opacity <= 0.005) return;

      const sx = zone.x * imgW;
      const sy = zone.y * imgH;
      const sw = zone.w * imgW;
      const sh = zone.h * imgH;

      const dx = fit.x + zone.x * fit.w;
      const dy = fit.y + zone.y * fit.h;
      const dw = zone.w * fit.w;
      const dh = zone.h * fit.h;

      const cx = dx + dw / 2;
      const cy = dy + dh / 2;

      ctx.save();
      ctx.globalAlpha = zState.opacity;
      ctx.translate(cx + zState.tx * w, cy + zState.ty * h);
      if (zState.rotation !== 0) ctx.rotate(zState.rotation);
      if (zState.scaleX !== 1 || zState.scaleY !== 1) {
        ctx.scale(zState.scaleX, zState.scaleY);
      }
      ctx.drawImage(image, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      // Crisp 6A-Slide-1-style kinetic highlight ribbon across the top headline zone
      if (!reducedMotion && idx === 0 && zState.opacity > 0.7) {
        drawKineticTitleSweep(
          ctx,
          dx + zState.tx * w,
          dy + zState.ty * h,
          dw,
          dh,
          motion.progress,
          config.accentColors[0]
        );
      }

      // Celebratory contact burst when focal zones snap into place
      if (
        !reducedMotion &&
        (idx === 1 || idx === 2) &&
        zState.landingPulse > 0.04 &&
        zState.landingPulse < 0.92
      ) {
        drawImpactBurst(
          ctx,
          cx,
          cy,
          zState.landingPulse,
          config.accentColors[idx % config.accentColors.length],
          Math.min(54, Math.min(dw, dh) * 0.36)
        );
      }
    });

    // Signature vocal acoustic pulse waves near the poster's upper edge
    if (!reducedMotion) {
      const dir = hashSlideId(config.id) % 2 === 0 ? 1 : -1;
      drawAcousticPulseWaves(
        ctx,
        dir === 1 ? fit.x + fit.w * 0.87 : fit.x + fit.w * 0.13,
        fit.y + fit.h * 0.13,
        motion.progress,
        motion.speechEnergy,
        config.accentColors[0],
        dir
      );
    }
  } else {
    // Floating cinema poster card with soft depth shadow & 4-act smart multi-band choreography
    ctx.save();
    if (!reducedMotion) {
      ctx.shadowColor = "rgba(10, 22, 30, 0.28)";
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
    }
    const r = 18;
    ctx.beginPath();
    ctx.moveTo(fit.x + r, fit.y);
    ctx.lineTo(fit.x + fit.w - r, fit.y);
    ctx.quadraticCurveTo(fit.x + fit.w, fit.y, fit.x + fit.w, fit.y + r);
    ctx.lineTo(fit.x + fit.w, fit.y + fit.h - r);
    ctx.quadraticCurveTo(
      fit.x + fit.w,
      fit.y + fit.h,
      fit.x + fit.w - r,
      fit.y + fit.h
    );
    ctx.lineTo(fit.x + r, fit.y + fit.h);
    ctx.quadraticCurveTo(fit.x, fit.y + fit.h, fit.x, fit.y + fit.h - r);
    ctx.lineTo(fit.x, fit.y + r);
    ctx.quadraticCurveTo(fit.x, fit.y, fit.x + r, fit.y);
    ctx.closePath();
    ctx.fillStyle = asset.sampledBgColor;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.clip();

    if (asset.kineticLayers && !reducedMotion) {
      const { ambientBackdrop, bandCanvases, bandRects, bands } =
        asset.kineticLayers;

      // Color-matched soft-focus backdrop ensures zero harsh seams during 4-act band entrances
      ctx.drawImage(ambientBackdrop, fit.x, fit.y, fit.w, fit.h);

      const categoryBias = config.cinemaProfile?.intensityBias ?? 1.0;
      const legibilityDamp =
        config.cinemaProfile?.category === "typography" ? 0.78 : 1.0;
      const bandGain =
        getMotionIntensityFactor(intensity) * categoryBias * legibilityDamp;
      const settleDamp =
        motion.progress > 0.86
          ? 1 - easeInOutQuart((motion.progress - 0.86) / 0.14)
          : 1;

      const bandStates = computeZonesChoreography(
        bands,
        motion.progress,
        motion.speechEnergy,
        motion.hierarchy.highlight,
        bandGain,
        settleDamp,
        false
      );

      bands.forEach((band, idx) => {
        const bState = bandStates[idx];
        const bCanvas = bandCanvases[idx];
        const bRect = bandRects[idx];
        if (!bState || !bCanvas || !bRect || bState.opacity <= 0.005) return;

        const dy = fit.y + bRect.yRatio * fit.h;
        const dh = bRect.hRatio * fit.h;
        const cx = fit.x + fit.w / 2;
        const cy = dy + dh / 2;

        ctx.save();
        ctx.globalAlpha = bState.opacity;
        // Keep vertical spring & squash-stretch vivid while keeping horizontal/rotation edges seamless inside the card
        const isArriving = motion.progress < band.enterEnd + 0.08;
        const xScale = isArriving ? 0.42 : 0.28;
        const yScale = isArriving ? 0.72 : 0.56;
        const rotScale = isArriving ? 0.48 : 0.34;
        ctx.translate(
          cx + bState.tx * fit.w * xScale,
          cy + bState.ty * fit.h * yScale
        );
        if (bState.rotation !== 0) ctx.rotate(bState.rotation * rotScale);
        if (bState.scaleX !== 1 || bState.scaleY !== 1) {
          ctx.scale(bState.scaleX, bState.scaleY);
        }
        ctx.drawImage(bCanvas, -fit.w / 2, -dh / 2, fit.w, dh);
        ctx.restore();

        // Signature kinetic title highlight sweep over the headline band (Band 0)
        if (idx === 0 && bState.opacity > 0.7) {
          drawKineticTitleSweep(
            ctx,
            fit.x,
            fit.y + band.y * fit.h + bState.ty * fit.h * yScale,
            fit.w,
            band.h * fit.h,
            motion.progress,
            config.accentColors[0]
          );
        }

        // Celebratory contact burst right as middle hero & footer bands land
        if (
          (idx === 1 || idx === 2) &&
          bState.landingPulse > 0.04 &&
          bState.landingPulse < 0.92
        ) {
          const burstX =
            idx === 1 ? fit.x + fit.w * 0.22 : fit.x + fit.w * 0.78;
          drawImpactBurst(
            ctx,
            burstX,
            cy,
            bState.landingPulse,
            config.accentColors[idx % config.accentColors.length],
            46
          );
        }
      });

      // Cross-lock seamlessly to the razor-sharp unfeathered original on final settle
      if (motion.progress >= 0.88) {
        const crispAlpha = Math.min(1, (motion.progress - 0.88) / 0.1);
        ctx.save();
        ctx.globalAlpha = crispAlpha;
        ctx.drawImage(image, 0, 0, imgW, imgH, fit.x, fit.y, fit.w, fit.h);
        ctx.restore();
      }
    } else {
      ctx.drawImage(image, 0, 0, imgW, imgH, fit.x, fit.y, fit.w, fit.h);
    }

    // Subtle silk light-ribbon sweeping gently down the poster on arrival (0.0 -> 0.24)
    if (!reducedMotion && motion.progress < 0.24) {
      const sweepT = motion.progress / 0.24;
      const bandY = fit.y + sweepT * fit.h;
      const silk = ctx.createLinearGradient(0, bandY - 90, 0, bandY + 90);
      silk.addColorStop(0, "rgba(255,255,255,0)");
      silk.addColorStop(0.5, `rgba(255,255,255,${(1 - sweepT) * 0.24})`);
      silk.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = silk;
      ctx.fillRect(fit.x, fit.y, fit.w, fit.h);
    }

    // Voice-synced gentle reading luminance gliding top -> middle -> bottom with narration
    if (!reducedMotion && motion.progress > 0.08 && motion.progress < 0.94) {
      const readY = fit.y + fit.h * (0.18 + motion.progress * 0.66);
      const auraAlpha = 0.07 + motion.speechEnergy * 0.09;
      const aura = ctx.createRadialGradient(
        fit.x + fit.w * 0.5,
        readY,
        fit.w * 0.05,
        fit.x + fit.w * 0.5,
        readY,
        fit.w * 0.55
      );
      aura.addColorStop(0, `rgba(255, 255, 255, ${auraAlpha})`);
      aura.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(fit.x, fit.y, fit.w, fit.h);
    }
    ctx.restore();

    // Signature vocal acoustic pulse waves radiating cleanly beside the poster's upper corner
    if (!reducedMotion) {
      const dir = hashSlideId(config.id) % 2 === 0 ? 1 : -1;
      drawAcousticPulseWaves(
        ctx,
        dir === 1 ? fit.x + fit.w * 0.88 : fit.x + fit.w * 0.12,
        fit.y + fit.h * 0.14,
        motion.progress,
        motion.speechEnergy,
        config.accentColors[0],
        dir
      );
    }
  }

  // 3. Level 2 Narrative: Bespoke continuous 2D story animations locked to poster coordinates
  if (!reducedMotion) {
    renderSlideStoryEffects(ctx, config.id, motion.progress, w, h);
    if (
      config.cinemaProfile?.category === "landscape" ||
      config.animationMode === "kinetic"
    ) {
      drawGrowingSprout(
        ctx,
        w * 0.065,
        h * 0.95,
        motion.progress,
        0.12,
        config.accentColors[0],
        26
      );
      drawGrowingSprout(
        ctx,
        w * 0.935,
        h * 0.95,
        motion.progress,
        0.24,
        config.accentColors[1],
        24
      );
    }
  }
  ctx.restore();

  // 4. Level 1 Ambient: Living sunlight wash & depth-layered eco-pollen motes
  const sunShift =
    Math.sin(motion.progress * Math.PI * 2) * w * 0.08 + motion.parallaxX * w;
  const radial = ctx.createRadialGradient(
    w * 0.78 + sunShift,
    h * 0.14 + motion.parallaxY * h,
    w * 0.04,
    w * 0.78 + sunShift,
    h * 0.14 + motion.parallaxY * h,
    w * 0.85
  );
  radial.addColorStop(
    0,
    `rgba(255, 255, 255, ${0.12 + motion.hierarchy.ambient * 0.07})`
  );
  radial.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  if (!reducedMotion) {
    drawFloatingPollenParticles(
      ctx,
      w,
      h,
      motion.progress,
      config.accentColors,
      motion.hierarchy.ambient,
      motion.parallaxX,
      motion.parallaxY
    );
  }

  // 5. Level 1 Ambient: Drifting eco-leaves along the margins
  for (const leaf of motion.leaves) {
    ctx.save();
    ctx.globalAlpha = leaf.opacity;
    ctx.translate(leaf.x * w, leaf.y * h);
    ctx.rotate(leaf.rotation);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size * 0.55, leaf.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Level 3 Highlight: Subtle speech-synced focal luminance & four-point sparkles
  if (!reducedMotion && motion.focalHighlight > 0.04) {
    const fp = config.cinemaProfile?.focalPoint ?? { x: 0.5, y: 0.5 };
    drawFocalSpotlight(
      ctx,
      w,
      h,
      fp.x,
      fp.y,
      motion.focalHighlight * 0.82,
      config.accentColors[0]
    );
  }

  for (const sp of motion.sparkles) {
    if (sp.opacity > 0.02) {
      drawFourPointSparkle(
        ctx,
        sp.x * w,
        sp.y * h,
        sp.size * w,
        sp.color,
        sp.opacity
      );
    }
  }

  // 7. Diagonal light sheen settle
  if (motion.shimmerRatio >= 0 && motion.shimmerRatio <= 1) {
    const sweepX = -w * 0.35 + motion.shimmerRatio * w * 1.7;
    ctx.save();
    const sheen = ctx.createLinearGradient(
      sweepX - w * 0.14,
      0,
      sweepX + w * 0.14,
      h * 0.35
    );
    sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.22)");
    sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

/**
 * Reusable canvas compositor for multi-poster sequential animated videos,
 * handling seamless cross-slide transitions with eco-leaf sweeps and no subtitles.
 */
export class MultiSlideRenderer {
  private prevBuffer: HTMLCanvasElement;
  private currBuffer: HTMLCanvasElement;
  private prevCtx: CanvasRenderingContext2D;
  private currCtx: CanvasRenderingContext2D;
  private cachedPrevSlideId: string | null = null;

  constructor(width = 720, height = 1018) {
    this.prevBuffer = document.createElement("canvas");
    this.prevBuffer.width = width;
    this.prevBuffer.height = height;
    this.currBuffer = document.createElement("canvas");
    this.currBuffer.width = width;
    this.currBuffer.height = height;

    const pCtx = this.prevBuffer.getContext("2d");
    const cCtx = this.currBuffer.getContext("2d");
    if (!pCtx || !cCtx) {
      throw new Error("Não foi possível inicializar o motor gráfico do vídeo.");
    }
    this.prevCtx = pCtx;
    this.currCtx = cCtx;
  }

  public resetCache() {
    this.cachedPrevSlideId = null;
  }

  public renderFrame(
    ctx: CanvasRenderingContext2D,
    slides: LoadedSlideAsset[],
    seqState: ActiveSequenceState,
    activeSubtitle: SubtitleCue | null,
    reducedMotion: boolean,
    options?: {
      intensity?: MotionIntensity;
      speechProfiles?: Array<SpeechAudioProfile | null>;
    }
  ) {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const activeSlide = slides[seqState.slideIndex];
    if (!activeSlide) return;

    const intensity = options?.intensity ?? "equilibrada";
    const activeProfile =
      options?.speechProfiles?.[seqState.slideIndex] ?? null;

    const prevSlide =
      seqState.previousSlideIndex !== null
        ? slides[seqState.previousSlideIndex]
        : null;

    if (prevSlide && seqState.transitionProgress < 0.999 && !reducedMotion) {
      const prevCacheKey = `${prevSlide.config.id}:${intensity}`;
      if (this.cachedPrevSlideId !== prevCacheKey) {
        const prevProfile =
          seqState.previousSlideIndex !== null
            ? (options?.speechProfiles?.[seqState.previousSlideIndex] ?? null)
            : null;
        renderSingleSlideToContext(
          this.prevCtx,
          prevSlide,
          10,
          10,
          false,
          intensity,
          prevProfile
        );
        this.cachedPrevSlideId = prevCacheKey;
      }
      renderSingleSlideToContext(
        this.currCtx,
        activeSlide,
        seqState.localTime,
        seqState.localDuration,
        false,
        intensity,
        activeProfile
      );

      renderSlideTransition(
        ctx,
        this.prevBuffer,
        this.currBuffer,
        w,
        h,
        seqState.transitionProgress,
        seqState.transitionType,
        activeSlide.config.accentColors,
        activeSlide.config.cinemaProfile?.focalPoint ?? { x: 0.5, y: 0.5 }
      );
    } else {
      renderSingleSlideToContext(
        ctx,
        activeSlide,
        seqState.localTime,
        seqState.localDuration,
        reducedMotion,
        intensity,
        activeProfile
      );
    }
    void activeSubtitle;
  }
}
