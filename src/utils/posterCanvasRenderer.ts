import { ECOPONTOS } from "../data/presets";
import type {
  LayerTransform,
  PosterFrameState,
  SubtitleCue,
} from "./animationTimeline";
import type { ExtractedSprite, PosterAssets } from "./posterSprites";

export type RenderOptions = {
  viewMode: "animated" | "original";
  showSubtitles: boolean;
  activeSubtitle: SubtitleCue | null;
};

function drawTransformedSprite(
  ctx: CanvasRenderingContext2D,
  sprite: ExtractedSprite,
  transform: LayerTransform,
  canvasW: number,
  canvasH: number,
  pivotXRatio = 0.5,
  pivotYRatio = 0.5
) {
  if (transform.opacity <= 0.005) return;

  const dx = sprite.box.x * canvasW;
  const dy = sprite.box.y * canvasH;
  const dw = sprite.box.w * canvasW;
  const dh = sprite.box.h * canvasH;

  const pivotX = dx + dw * pivotXRatio;
  const pivotY = dy + dh * pivotYRatio;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, transform.opacity));
  ctx.translate(
    pivotX + transform.tx * canvasW,
    pivotY + transform.ty * canvasH
  );
  if (transform.rotation !== 0) {
    ctx.rotate(transform.rotation);
  }
  if (transform.scale !== 1) {
    ctx.scale(transform.scale, transform.scale);
  }
  ctx.drawImage(
    sprite.canvas,
    -dw * pivotXRatio,
    -dh * pivotYRatio,
    dw,
    dh
  );
  ctx.restore();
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

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawWrappedSubtitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  w: number,
  h: number
) {
  const maxWidth = w * 0.86;
  const fontSize = Math.round(w * 0.0265);
  ctx.save();
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  const lineHeight = fontSize * 1.32;
  const padX = w * 0.032;
  const padY = fontSize * 0.42;
  const longestLine = Math.max(
    ...lines.map((line) => ctx.measureText(line).width)
  );
  const boxW = Math.min(w * 0.92, longestLine + padX * 2);
  const boxH = lines.length * lineHeight + padY * 2;
  const boxX = (w - boxW) / 2;
  const boxY = h - boxH - h * 0.01;

  ctx.fillStyle = "rgba(15, 37, 44, 0.88)";
  drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 10);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  lines.forEach((line, idx) => {
    const ly = boxY + padY + lineHeight * (idx + 0.5);
    ctx.fillText(line, w / 2, ly);
  });
  ctx.restore();
}

/**
 * Renders one synchronized animation frame of the user's environmental poster.
 */
export function renderPosterFrame(
  ctx: CanvasRenderingContext2D,
  assets: PosterAssets,
  frame: PosterFrameState,
  options: RenderOptions
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (options.viewMode === "original") {
    ctx.drawImage(assets.originalCanvas, 0, 0, w, h);
    if (options.showSubtitles && options.activeSubtitle) {
      drawWrappedSubtitle(ctx, options.activeSubtitle.text, w, h);
    }
    return;
  }

  // 1. Base gradient frame from the exact uploaded poster colors
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  assets.gradientStops.forEach((color, idx) => {
    grad.addColorStop(
      idx / Math.max(1, assets.gradientStops.length - 1),
      color
    );
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle living radial sunlight wash along the border
  const sunShift = Math.sin(frame.progress * Math.PI * 2) * w * 0.08;
  const radial = ctx.createRadialGradient(
    w * 0.78 + sunShift,
    h * 0.12,
    w * 0.04,
    w * 0.78 + sunShift,
    h * 0.12,
    w * 0.85
  );
  radial.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  radial.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  // 2. White rounded poster card with smooth entrance scale
  ctx.save();
  ctx.globalAlpha = frame.cardOpacity;
  ctx.translate(w / 2, h / 2);
  ctx.scale(frame.cardScale, frame.cardScale);
  ctx.translate(-w / 2, -h / 2);
  ctx.drawImage(assets.cleanBackdropCanvas, 0, 0, w, h);
  ctx.restore();

  // 3. Gentle drifting eco-leaves inside card margins
  for (const leaf of frame.leaves) {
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

  // 4. Megaphone acoustic wave arcs radiating leftward toward "ATENÇÃO"
  if (frame.megaphoneWaves.length > 0) {
    const nozzleX = w * 0.695;
    const nozzleY = h * 0.148;
    for (const wave of frame.megaphoneWaves) {
      const radius = w * (0.045 + wave.progress * 0.13);
      ctx.save();
      ctx.globalAlpha = wave.opacity;
      ctx.strokeStyle = "#17B8CD";
      ctx.lineWidth = Math.max(2.5, (1 - wave.progress) * 6.5);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(nozzleX, nozzleY, radius, Math.PI * 0.76, Math.PI * 1.24);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Kinetic yellow highlight sweep behind "PÁRA DE POLUIR!"
  if (frame.line1Highlight > 0.02) {
    ctx.save();
    ctx.globalAlpha = frame.line1Highlight * 0.34;
    ctx.fillStyle = "#FACC15";
    drawRoundedRectPath(
      ctx,
      w * 0.185,
      h * 0.264,
      w * 0.695,
      h * 0.052,
      10
    );
    ctx.fill();
    ctx.restore();
  }

  // 6. Core poster layers extracted directly from the user's image
  drawTransformedSprite(ctx, assets.sprites.atencao, frame.atencao, w, h, 0.5, 0.55);
  drawTransformedSprite(ctx, assets.sprites.megaphone, frame.megaphone, w, h, 0.72, 0.62);
  drawTransformedSprite(ctx, assets.sprites.line1, frame.line1, w, h, 0.5, 0.5);
  drawTransformedSprite(ctx, assets.sprites.line2, frame.line2, w, h, 0.5, 0.5);
  drawTransformedSprite(ctx, assets.sprites.line3, frame.line3, w, h, 0.5, 0.5);

  // Sparkles around "AGRADECE!" on Act 2 climax
  if (frame.line3Sparkle > 0.02) {
    drawFourPointSparkle(
      ctx,
      w * 0.765,
      h * 0.392,
      w * 0.024 * frame.line3Sparkle,
      "#10B981",
      frame.line3Sparkle
    );
    drawFourPointSparkle(
      ctx,
      w * 0.225,
      h * 0.41,
      w * 0.018 * frame.line3Sparkle,
      "#06B6D4",
      frame.line3Sparkle * 0.9
    );
    drawFourPointSparkle(
      ctx,
      w * 0.785,
      h * 0.422,
      w * 0.014 * frame.line3Sparkle,
      "#F59E0B",
      frame.line3Sparkle * 0.85
    );
  }

  // Girl stands behind bins — draw girl first, then bins in front
  drawTransformedSprite(ctx, assets.sprites.girl, frame.girl, w, h, 0.55, 0.9);

  // Soft glowing halo behind highlighted ecoponto during Act 3
  ECOPONTOS.forEach((eco, idx) => {
    const intensity = frame.binHighlights[idx];
    if (intensity > 0.03) {
      const cx = eco.centerXRatio * w;
      const cy = eco.centerYRatio * h;
      const halo = ctx.createRadialGradient(
        cx,
        cy,
        w * 0.02,
        cx,
        cy,
        w * 0.145
      );
      halo.addColorStop(0, `${eco.color}55`);
      halo.addColorStop(1, `${eco.color}00`);
      ctx.save();
      ctx.globalAlpha = intensity;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.145, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

  drawTransformedSprite(ctx, assets.sprites.bins, frame.bins, w, h, 0.5, 0.88);

  // Clean ecoponto callout label floating smoothly above active bin during Act 3
  ECOPONTOS.forEach((eco, idx) => {
    const intensity = frame.binHighlights[idx];
    if (intensity > 0.08) {
      const cx = eco.centerXRatio * w;
      const cy = h * 0.742 - intensity * h * 0.012;
      const fontSize = Math.round(w * 0.026);
      ctx.save();
      ctx.globalAlpha = intensity;
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const textW = ctx.measureText(eco.label).width;
      const padX = w * 0.022;
      const boxW = textW + padX * 2;
      const boxH = fontSize * 1.75;

      ctx.fillStyle = eco.color;
      drawRoundedRectPath(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, boxH / 2);
      ctx.fill();

      ctx.fillStyle = eco.id === "amarelo" ? "#0F252C" : "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(eco.label, cx, cy + 0.5);
      ctx.restore();
    }
  });

  // 7. Celebratory Act 4 diagonal light sheen across the card
  if (frame.shimmerRatio >= 0 && frame.shimmerRatio <= 1) {
    const sweepX = -w * 0.35 + frame.shimmerRatio * w * 1.7;
    ctx.save();
    const sheen = ctx.createLinearGradient(
      sweepX - w * 0.14,
      0,
      sweepX + w * 0.14,
      h * 0.35
    );
    sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.28)");
    sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 8. Optional PT-PT synced subtitles rendered cleanly inside the frame
  if (options.showSubtitles && options.activeSubtitle) {
    drawWrappedSubtitle(ctx, options.activeSubtitle.text, w, h);
  }
}
