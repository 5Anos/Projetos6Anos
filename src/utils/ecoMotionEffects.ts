import type { TransitionType } from "../data/videoSlides";
import {
  clamp01,
  cubicBezierPoint,
  easeAnticipateOvershoot,
  easeInOutQuart,
  easeOutBack,
  easeOutCubic,
  easeOutQuint,
  segmentProgress,
} from "./animationTimeline";

export type RecyclableKind = "glass" | "paper" | "plastic" | "box" | "trash";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Draws a crisp flat-illustrated recyclable item (glass bottle, paper sheet, plastic bottle,
 * cardboard box, or crumpled trash ball) centered at (0,0).
 */
function drawRecyclableGlyph(
  ctx: CanvasRenderingContext2D,
  kind: RecyclableKind,
  size: number
) {
  const s = size;
  ctx.save();
  if (kind === "glass") {
    ctx.fillStyle = "#16A34A";
    ctx.strokeStyle = "#0F3D21";
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -s * 0.28, -s * 0.12, s * 0.56, s * 0.72, s * 0.16);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -s * 0.12, -s * 0.56, s * 0.24, s * 0.48, s * 0.06);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    drawRoundedRect(ctx, -s * 0.16, 0, s * 0.1, s * 0.44, s * 0.05);
    ctx.fill();
  } else if (kind === "plastic") {
    ctx.fillStyle = "#38BDF8";
    ctx.strokeStyle = "#0C4A6E";
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -s * 0.27, -s * 0.14, s * 0.54, s * 0.72, s * 0.14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#F59E0B";
    drawRoundedRect(ctx, -s * 0.15, -s * 0.52, s * 0.3, s * 0.22, s * 0.05);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(-s * 0.25, s * 0.08, s * 0.5, s * 0.22);
  } else if (kind === "paper") {
    ctx.fillStyle = "#EFF6FF";
    ctx.strokeStyle = "#1D4ED8";
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -s * 0.36, -s * 0.44, s * 0.72, s * 0.88, s * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#60A5FA";
    ctx.lineWidth = 2.2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, i * s * 0.18);
      ctx.lineTo(s * 0.2, i * s * 0.18);
      ctx.stroke();
    }
  } else if (kind === "box") {
    ctx.fillStyle = "#D97706";
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -s * 0.4, -s * 0.34, s * 0.8, s * 0.68, s * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FDE68A";
    ctx.fillRect(-s * 0.1, -s * 0.34, s * 0.2, s * 0.68);
  } else {
    ctx.fillStyle = "#DCFCE7";
    ctx.strokeStyle = "#15803D";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const r = i % 2 === 0 ? s * 0.42 : s * 0.3;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a celebratory radial burst of eco-sparks and expanding ring at (x, y).
 */
export function drawImpactBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number, // 0..1
  color: string,
  radius = 48
) {
  if (t <= 0 || t >= 1) return;
  const eased = easeOutQuint(t);
  const alpha = (1 - t) * 0.88;

  ctx.save();
  ctx.translate(x, y);

  // Expanding contact ripple ring
  ctx.globalAlpha = alpha * 0.62;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, (1 - t) * 5);
  ctx.beginPath();
  ctx.arc(0, 0, radius * (0.22 + eased * 0.92), 0, Math.PI * 2);
  ctx.stroke();

  // Secondary inner echo ring
  if (t > 0.12) {
    const innerT = (t - 0.12) / 0.88;
    ctx.globalAlpha = (1 - innerT) * 0.38;
    ctx.lineWidth = Math.max(1, (1 - innerT) * 3);
    ctx.beginPath();
    ctx.arc(0, 0, radius * (0.12 + easeOutCubic(innerT) * 0.6), 0, Math.PI * 2);
    ctx.stroke();
  }

  // 8 flying kinetic rays
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI * 2) / 8 + 0.2;
    const r0 = radius * (0.22 + eased * 0.44);
    const r1 = radius * (0.4 + eased * 0.96);
    ctx.strokeStyle = i % 2 === 0 ? color : "#FACC15";
    ctx.lineWidth = 3 * (1 - t * 0.5);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
    ctx.lineTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Animates a recyclable object flying along an organic cubic-Bezier arc with
 * launch anticipation squash, velocity-aligned tumble, and contact ripple burst.
 */
export function drawFlyingRecyclableArc(
  ctx: CanvasRenderingContext2D,
  opts: {
    kind: RecyclableKind;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    peakLift: number;
    progress: number;
    startAt: number;
    endAt: number;
    burstColor: string;
    size?: number;
  }
) {
  const {
    kind,
    startX,
    startY,
    endX,
    endY,
    peakLift,
    progress,
    startAt,
    endAt,
    burstColor,
    size = 44,
  } = opts;

  const flightEnd = startAt + (endAt - startAt) * 0.72;
  const flightT = segmentProgress(progress, startAt, flightEnd);
  const burstT = segmentProgress(progress, flightEnd - 0.02, endAt);

  // Organic cubic Bezier control points with gentle lateral sweep
  const dir = endX >= startX ? 1 : -1;
  const p0 = { x: startX, y: startY };
  const p1 = {
    x: startX + (endX - startX) * 0.28 + dir * 24,
    y: Math.min(startY, endY) - peakLift * 1.18,
  };
  const p2 = {
    x: startX + (endX - startX) * 0.78,
    y: Math.min(startY, endY) - peakLift * 0.92,
  };
  const p3 = { x: endX, y: endY };

  if (progress >= startAt && progress <= flightEnd) {
    const curvedT = easeInOutQuart(flightT);
    const pos = cubicBezierPoint(p0, p1, p2, p3, curvedT);

    // Soft curved trajectory breadcrumb trail
    ctx.save();
    for (let i = 1; i <= 5; i++) {
      const bt = Math.max(0, curvedT - i * 0.048);
      const bPos = cubicBezierPoint(p0, p1, p2, p3, bt);
      ctx.globalAlpha = (1 - i * 0.17) * 0.45 * Math.sin(flightT * Math.PI);
      ctx.fillStyle = burstColor;
      ctx.beginPath();
      ctx.arc(bPos.x, bPos.y, Math.max(1.5, 4.6 - i * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Anticipation squash at launch -> full flight -> shrink smoothly into bin mouth
    let scaleX = 1;
    let scaleY = 1;
    if (flightT < 0.18) {
      const pop = easeAnticipateOvershoot(flightT / 0.18, 0.15, 1.3);
      scaleX = Math.max(0.2, pop * 1.06);
      scaleY = Math.max(0.2, pop * 0.94);
    } else if (flightT > 0.8) {
      const shrink = Math.max(0.25, 1 - (flightT - 0.8) / 0.24);
      scaleX = shrink * 0.92;
      scaleY = shrink * 1.08;
    }

    const alpha =
      flightT < 0.1
        ? flightT / 0.1
        : flightT > 0.88
          ? Math.max(0, 1 - (flightT - 0.88) / 0.12)
          : 1;

    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(pos.x, pos.y);
    ctx.rotate(curvedT * Math.PI * 2.15 * dir);
    ctx.scale(scaleX, scaleY);
    drawRecyclableGlyph(ctx, kind, size);
    ctx.restore();
  }

  if (burstT > 0 && burstT < 1) {
    drawImpactBurst(ctx, endX, endY, burstT, burstColor, size * 1.22);
  }
}

/**
 * Draws a crisp continuously spinning 3-arrow recycling ring emblem.
 */
export function drawSpinningRecycleEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angleRad: number,
  color: string,
  alpha = 0.24
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, radius * 0.15);
  ctx.lineCap = "round";

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0.18, (Math.PI * 2) / 3 - 0.34);
    ctx.stroke();

    const endA = (Math.PI * 2) / 3 - 0.26;
    const ax = Math.cos(endA) * radius;
    const ay = Math.sin(endA) * radius;
    ctx.translate(ax, ay);
    ctx.rotate(endA + Math.PI / 2);
    const ah = radius * 0.26;
    ctx.beginPath();
    ctx.moveTo(ah * 0.7, 0);
    ctx.lineTo(-ah * 0.45, -ah * 0.58);
    ctx.lineTo(-ah * 0.45, ah * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draws a charming animated paper airplane gliding along a smooth cubic-Bezier path
 * with a dashed wind ribbon behind it.
 */
export function drawPaperAirplane(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  opts: {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    arcY: number;
    phaseOffset?: number;
    color?: string;
    size?: number;
  }
) {
  const {
    startX,
    startY,
    endX,
    endY,
    arcY,
    phaseOffset = 0,
    color = "#FFFFFF",
    size = 34,
  } = opts;

  const t = (progress * 1.1 + phaseOffset) % 1;
  const p0 = { x: startX * w, y: startY * h };
  const p1 = {
    x: (startX + (endX - startX) * 0.33) * w,
    y: (startY - arcY * 1.15) * h,
  };
  const p2 = {
    x: (startX + (endX - startX) * 0.68) * w,
    y: (endY - arcY * 0.85) * h,
  };
  const p3 = { x: endX * w, y: endY * h };

  const curr = cubicBezierPoint(p0, p1, p2, p3, t);
  const prev = cubicBezierPoint(p0, p1, p2, p3, Math.max(0, t - 0.02));
  const angle = Math.atan2(curr.y - prev.y, curr.x - prev.x);
  const fade = Math.sin(t * Math.PI);

  if (fade <= 0.03) return;

  ctx.save();
  ctx.globalAlpha = fade * 0.62;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.8;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const u = Math.max(0, t - (1 - i / steps) * 0.24);
    const pt = cubicBezierPoint(p0, p1, p2, p3, u);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = Math.min(1, fade * 1.55);
  ctx.translate(curr.x, curr.y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = "#1E3A8A";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(size * 0.65, 0);
  ctx.lineTo(-size * 0.5, -size * 0.42);
  ctx.lineTo(-size * 0.25, 0);
  ctx.lineTo(-size * 0.5, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#93C5FD";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size * 0.55, 0);
  ctx.lineTo(-size * 0.25, 0);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a fluttering 2D eco-butterfly moving organically along curved nature paths.
 */
export function drawEcoButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timePhase: number,
  wingColor: string,
  size = 18,
  alpha = 0.92
) {
  if (alpha <= 0.02) return;
  // Variable rhythmic wingbeat (slight glide pauses like real butterflies)
  const flap = 0.3 + Math.pow(Math.abs(Math.sin(timePhase * 15)), 0.85) * 0.7;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(Math.sin(timePhase * 4.5) * 0.26);

  ctx.fillStyle = wingColor;
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 1.6;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir * flap, 1);
    ctx.beginPath();
    ctx.ellipse(
      size * 0.48,
      -size * 0.22,
      size * 0.52,
      size * 0.36,
      -0.35,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(
      size * 0.36,
      size * 0.24,
      size * 0.36,
      size * 0.26,
      0.3,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = "#1E293B";
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.1, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an animated spring-pop circular checkmark badge synced to poster tips.
 */
export function drawCheckmarkPop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  startAt: number,
  color = "#16A34A",
  radius = 18
) {
  const t = segmentProgress(progress, startAt, startAt + 0.13);
  if (t <= 0.01) return;
  const scale = easeAnticipateOvershoot(t, 0.14, 1.45);
  const pulse =
    progress > startAt + 0.13
      ? 1 + Math.sin((progress - startAt) * 11) * 0.045
      : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * pulse, scale * pulse);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-radius * 0.42, radius * 0.02);
  ctx.lineTo(-radius * 0.1, radius * 0.34);
  ctx.lineTo(radius * 0.44, -radius * 0.28);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws gently rotating warm sunlight rays behind a focal illustration.
 */
export function drawSunburstRays(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angle: number,
  color: string,
  alpha = 0.14
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  const rays = 12;
  for (let i = 0; i < rays; i++) {
    ctx.rotate((Math.PI * 2) / rays);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-radius * 0.11, -radius);
    ctx.lineTo(radius * 0.11, -radius);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws rising floating mini hearts & emerald leaves.
 */
export function drawFloatingHeartsAndLeaves(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  w: number,
  h: number
) {
  const items = [
    { dx: -0.13, speed: 0.85, phase: 0.05, kind: "heart", color: "#EF4444" },
    { dx: 0.12, speed: 0.8, phase: 0.28, kind: "leaf", color: "#10B981" },
    { dx: -0.04, speed: 0.94, phase: 0.5, kind: "leaf", color: "#22C55E" },
    { dx: 0.17, speed: 0.74, phase: 0.72, kind: "heart", color: "#F59E0B" },
    { dx: -0.18, speed: 0.78, phase: 0.88, kind: "leaf", color: "#0EA5E9" },
  ];

  items.forEach((item, idx) => {
    const cycle = (progress * item.speed * 1.4 + item.phase) % 1;
    const alpha = Math.sin(cycle * Math.PI) * 0.84;
    if (alpha <= 0.03) return;
    const x = cx + item.dx * w + Math.sin(cycle * Math.PI * 3 + idx) * 18;
    const y = cy - cycle * h * 0.28;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = item.color;
    if (item.kind === "heart") {
      const s = 9 + Math.sin(cycle * Math.PI) * 4;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s, -s * 0.45, -s * 0.5, -s * 1.1, 0, -s * 0.4);
      ctx.bezierCurveTo(s * 0.5, -s * 1.1, s, -s * 0.45, 0, s * 0.35);
      ctx.fill();
    } else {
      ctx.rotate(Math.sin(cycle * Math.PI * 2 + idx) * 0.7);
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

/**
 * Draws an organic growing plant sprout with unfurling twin leaves.
 */
export function drawGrowingSprout(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  startAt: number,
  color = "#16A34A",
  size = 28
) {
  const growT = segmentProgress(progress, startAt, startAt + 0.24);
  if (growT <= 0.01) return;

  const stemH = size * easeOutQuint(growT);
  const leafT = segmentProgress(growT, 0.38, 1);
  const leafScale = easeOutBack(leafT, 1.35);
  const sway = Math.sin(progress * 10 + x * 0.01) * 0.08 * leafT;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);

  // Curved organic stem
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2.5, size * 0.11);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.08, -stemH * 0.5, 0, -stemH);
  ctx.stroke();

  // Twin unfurling leaves
  if (leafScale > 0.05) {
    ctx.fillStyle = color;
    ctx.save();
    ctx.translate(0, -stemH);
    ctx.scale(leafScale, leafScale);

    ctx.save();
    ctx.rotate(-0.62);
    ctx.beginPath();
    ctx.ellipse(-size * 0.34, 0, size * 0.36, size * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(0.62);
    ctx.beginPath();
    ctx.ellipse(size * 0.34, 0, size * 0.36, size * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
  ctx.restore();
}

/**
 * Level 1 Ambient: Depth-layered eco-pollen & luminous sunlight motes
 * drifting gently across the frame without ever interfering with poster text.
 */
export function drawFloatingPollenParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  colors: [string, string, string],
  ambientWeight: number,
  parallaxX = 0,
  parallaxY = 0
) {
  if (ambientWeight <= 0.02) return;
  const count = 12;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const depth = i % 3 === 0 ? 1.3 : i % 3 === 1 ? 0.9 : 0.6;
    const speed = 0.22 + (i % 4) * 0.08;
    const phase = (i * 0.29) % 1;
    const cycle = (progress * speed + phase) % 1;

    // Keep motes softly near outer margins & airy zones to protect central legibility
    const side = i % 2 === 0 ? 0.06 + ((i * 19) % 24) / 100 : 0.72 + ((i * 17) % 22) / 100;
    const x =
      side * w +
      Math.sin(cycle * Math.PI * 2 + i) * 18 * depth +
      parallaxX * w * depth;
    const y = (0.94 - cycle * 0.88) * h + parallaxY * h * depth;
    const alpha = Math.sin(cycle * Math.PI) * 0.32 * ambientWeight * depth;
    if (alpha <= 0.015) continue;

    const r = (2.2 + (i % 3) * 1.4) * depth;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 4 === 0 ? "#FFFFFF" : colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Level 3 Highlight: Subtle radial luminance lift centered on the slide's focal point
 * synced to spoken emphasis, guiding the viewer's eye without darkening poster text.
 */
export function drawFocalSpotlight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fx: number,
  fy: number,
  intensity: number,
  tintColor: string
) {
  if (intensity <= 0.03) return;
  const cx = fx * w;
  const cy = fy * h;
  const radius = Math.max(w, h) * 0.48;

  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.06, cx, cy, radius);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  grad.addColorStop(0.55, `${tintColor}14`);
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.globalAlpha = clamp01(intensity);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Signature 6A-Slide-1-style radiating acoustic pulse arcs synced to spoken energy,
 * adding lively vocal rhythm near poster titles or mascots without obstructing text.
 */
export function drawAcousticPulseWaves(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  speechEnergy: number,
  color: string,
  direction: 1 | -1 = 1
) {
  const activeFade =
    clamp01(segmentProgress(progress, 0.06, 0.16)) *
    (progress > 0.88 ? clamp01((1 - progress) / 0.12) : 1);
  const strength = activeFade * (0.35 + speechEnergy * 0.65);
  if (strength <= 0.04) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineCap = "round";

  for (let i = 0; i < 3; i++) {
    const waveCycle = (progress * 3.8 + i * 0.33) % 1;
    const radius = 16 + easeOutCubic(waveCycle) * 44;
    const waveAlpha = Math.sin(waveCycle * Math.PI) * 0.52 * strength;
    if (waveAlpha <= 0.02) continue;

    ctx.globalAlpha = waveAlpha;
    ctx.lineWidth = Math.max(2, (1 - waveCycle * 0.55) * 4.5);
    ctx.beginPath();
    if (direction === 1) {
      ctx.arc(0, 0, radius, -0.52, 0.52);
    } else {
      ctx.arc(0, 0, radius, Math.PI - 0.52, Math.PI + 0.52);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Signature 6A-Slide-1-style luminous kinetic highlight ribbon sweeping cleanly across
 * a poster's headline band during Act 1 arrival and mid-slide vocal emphasis.
 */
export function drawKineticTitleSweep(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  color: string
) {
  const pass1 = segmentProgress(progress, 0.07, 0.36);
  const pass2 = segmentProgress(progress, 0.52, 0.74);
  const activePass =
    pass1 > 0 && pass1 < 1
      ? { t: pass1, boost: 1.0 }
      : pass2 > 0 && pass2 < 1
        ? { t: pass2, boost: 0.65 }
        : null;

  if (!activePass) return;

  const { t, boost } = activePass;
  const bell = Math.sin(t * Math.PI);
  if (bell <= 0.02) return;

  const sweepCenterX = x + w * (-0.15 + easeInOutQuart(t) * 1.3);
  const ribbonW = w * 0.42;

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, Math.min(18, h * 0.22));
  ctx.clip();

  const grad = ctx.createLinearGradient(
    sweepCenterX - ribbonW * 0.5,
    y,
    sweepCenterX + ribbonW * 0.5,
    y + h * 0.35
  );
  grad.addColorStop(0, "rgba(255, 255, 255, 0)");
  grad.addColorStop(0.35, `${color}36`);
  grad.addColorStop(0.55, "rgba(255, 255, 255, 0.38)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");

  ctx.globalAlpha = bell * 0.85 * boost;
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Crisp glowing top/bottom underline accent gliding across the title band
  const lineW = w * (0.28 + bell * 0.48);
  const lineX = x + (w - lineW) * easeOutCubic(t);
  ctx.globalAlpha = bell * 0.58 * boost;
  ctx.fillStyle = color;
  drawRoundedRect(ctx, lineX, y + h - 5, lineW, 4, 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws celebratory eco-confetti & twinkling stars for the grand finale slide.
 */
export function drawCelebrationConfetti(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number
) {
  const fade = clamp01(segmentProgress(progress, 0.25, 0.42));
  if (fade <= 0.02) return;
  const colors = ["#10B981", "#FACC15", "#38BDF8", "#F97316", "#A855F7", "#FFFFFF"];

  for (let i = 0; i < 20; i++) {
    const seed = (i * 0.37) % 1;
    const cycle = (progress * (0.6 + (i % 5) * 0.12) + seed) % 1;
    const x = (((i * 73 + 41) % 100) / 100) * w + Math.sin(cycle * 9 + i) * 24;
    const y = -30 + cycle * (h + 60);
    const alpha = Math.sin(cycle * Math.PI) * 0.78 * fade;
    if (alpha <= 0.02) continue;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(cycle * Math.PI * 3.5 + i);
    ctx.fillStyle = colors[i % colors.length];
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-6, -3.5, 12, 7);
    }
    ctx.restore();
  }
}

/**
 * Draws an animated swirling eco-leaf curtain sweeping across cross-slide transitions.
 */
export function drawLeafCurtainTransition(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  transitionProgress: number,
  colors: readonly string[] = ["#10B981", "#22D3EE", "#FACC15", "#65A30D", "#38BDF8"]
) {
  const intensity = Math.sin(transitionProgress * Math.PI);
  if (intensity <= 0.02) return;

  const sweepX = w * (1.18 - transitionProgress * 1.36);

  ctx.save();
  for (let i = 0; i < 16; i++) {
    const depth = 0.7 + (i % 3) * 0.35;
    const rowY = ((i + 0.5) / 16) * h;
    const jitterX = Math.sin(i * 2.15) * 62 * depth;
    const x = sweepX + jitterX;
    const y = rowY + Math.cos(transitionProgress * Math.PI * 2 + i) * 28;

    ctx.save();
    ctx.globalAlpha = intensity * (0.72 + (i % 2) * 0.2);
    ctx.translate(x, y);
    ctx.rotate(transitionProgress * Math.PI * 2.4 + i);
    ctx.scale(depth, depth);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * EcoAnima 2.0 Cinema Transition Compositor supporting 8 distinct, fluid
 * transition families with zero black flashes between student posters.
 */
export function renderSlideTransition(
  ctx: CanvasRenderingContext2D,
  prevBuffer: HTMLCanvasElement,
  currBuffer: HTMLCanvasElement,
  w: number,
  h: number,
  t: number, // 0..1 eased progress
  transitionType: TransitionType,
  accentColors: [string, string, string],
  focalPoint: { x: number; y: number } = { x: 0.5, y: 0.5 }
) {
  const p = clamp01(t);
  const bell = Math.sin(p * Math.PI);

  // Always establish seamless outgoing base so zero black pixels ever appear
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(prevBuffer, 0, 0, w, h);

  switch (transitionType) {
    case "organicDissolve": {
      // Gentle warm sunlit cross-dissolve with subtle breathing scale
      ctx.save();
      const outScale = 1 - 0.025 * p;
      ctx.translate(w / 2, h / 2);
      ctx.scale(outScale, outScale);
      ctx.drawImage(prevBuffer, -w / 2, -h / 2, w, h);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = p;
      const inScale = 1.03 - 0.03 * p;
      ctx.translate(w / 2, h / 2);
      ctx.scale(inScale, inScale);
      ctx.drawImage(currBuffer, -w / 2, -h / 2, w, h);
      ctx.restore();

      // Soft warm daylight veil peaking smoothly at mid-dissolve
      if (bell > 0.02) {
        ctx.save();
        ctx.globalAlpha = bell * 0.16;
        const veil = ctx.createLinearGradient(0, 0, w, h);
        veil.addColorStop(0, "#FFFFFF");
        veil.addColorStop(1, accentColors[0]);
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      break;
    }

    case "leafSweep": {
      // Flowing diagonal leaf curtain paired with smooth cross-reveal
      ctx.save();
      ctx.globalAlpha = p;
      const inScale = 1.035 - 0.035 * p;
      ctx.translate(w / 2 + w * 0.05 * (1 - p), h / 2);
      ctx.scale(inScale, inScale);
      ctx.drawImage(currBuffer, -w / 2, -h / 2, w, h);
      ctx.restore();

      drawLeafCurtainTransition(ctx, w, h, p, [
        accentColors[0],
        accentColors[1],
        accentColors[2],
        "#10B981",
        "#FACC15",
      ]);
      break;
    }

    case "particleDrift": {
      // Luminous eco-particle wave carrying the seamless cross-blend
      ctx.save();
      ctx.globalAlpha = p;
      const driftY = (1 - p) * h * 0.03;
      ctx.drawImage(currBuffer, 0, driftY, w, h);
      ctx.restore();

      if (bell > 0.02) {
        ctx.save();
        const frontX = w * (-0.15 + p * 1.3);
        for (let i = 0; i < 24; i++) {
          const offset = Math.sin(i * 3.1) * w * 0.18;
          const px = frontX + offset;
          const py = ((i * 47 + 19) % 100) / 100 * h + Math.cos(p * 5 + i) * 20;
          const r = 3 + (i % 4) * 2.2;
          ctx.globalAlpha = bell * (0.45 + (i % 3) * 0.18);
          ctx.fillStyle = i % 3 === 0 ? "#FFFFFF" : accentColors[i % 3];
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }

    case "cameraZoom": {
      // Cinematic lens push-in: outgoing expands softly while incoming settles cleanly
      ctx.save();
      const outScale = 1 + 0.11 * p;
      ctx.translate(w / 2, h / 2);
      ctx.scale(outScale, outScale);
      ctx.drawImage(prevBuffer, -w / 2, -h / 2, w, h);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = p;
      const inScale = 0.91 + 0.09 * p;
      ctx.translate(w / 2, h / 2);
      ctx.scale(inScale, inScale);
      ctx.drawImage(currBuffer, -w / 2, -h / 2, w, h);
      ctx.restore();
      break;
    }

    case "lateralSlide": {
      // Smooth cinema inertia glide with subtle parallax lag & soft edge shadow
      ctx.save();
      const outX = -w * 0.24 * p;
      ctx.drawImage(prevBuffer, outX, 0, w, h);
      // Gentle depth shade on outgoing poster as incoming glides over
      ctx.fillStyle = `rgba(14, 21, 25, ${p * 0.26})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      const inX = w * (1 - p);
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetX = -10;
      ctx.drawImage(currBuffer, inX, 0, w, h);
      ctx.restore();
      break;
    }

    case "wipeReveal": {
      // Feathered diagonal light-curtain reveal
      const slant = w * 0.22;
      const edgeX = -slant + p * (w + slant * 2);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(edgeX + slant, 0);
      ctx.lineTo(edgeX - slant, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(currBuffer, 0, 0, w, h);
      ctx.restore();

      // Luminous diagonal ribbon along the wipe seam
      if (bell > 0.02) {
        ctx.save();
        ctx.globalAlpha = bell * 0.65;
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 10;
        ctx.shadowColor = accentColors[0];
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(edgeX + slant, -20);
        ctx.lineTo(edgeX - slant, h + 20);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case "depthParallax": {
      // 3D depth separation: outgoing recedes gently while incoming enters from foreground
      ctx.save();
      const outScale = 1 - 0.09 * p;
      ctx.translate(w / 2 - w * 0.04 * p, h / 2 + h * 0.02 * p);
      ctx.scale(outScale, outScale);
      ctx.drawImage(prevBuffer, -w / 2, -h / 2, w, h);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = p;
      const inScale = 1.09 - 0.09 * p;
      ctx.translate(w / 2 + w * 0.05 * (1 - p), h / 2 - h * 0.02 * (1 - p));
      ctx.scale(inScale, inScale);
      ctx.drawImage(currBuffer, -w / 2, -h / 2, w, h);
      ctx.restore();
      break;
    }

    case "irisMorph": {
      // Organic circular iris reveal expanding from the incoming poster's focal point
      const cx = focalPoint.x * w;
      const cy = focalPoint.y * h;
      const maxRadius = Math.hypot(
        Math.max(cx, w - cx),
        Math.max(cy, h - cy)
      );
      const radius = Math.max(2, maxRadius * easeOutCubic(p));

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(currBuffer, 0, 0, w, h);
      ctx.restore();

      // Subtle glowing rim along the expanding iris
      if (bell > 0.02) {
        ctx.save();
        ctx.globalAlpha = bell * 0.55;
        ctx.strokeStyle = accentColors[0];
        ctx.lineWidth = 6 * bell + 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
  }
}
