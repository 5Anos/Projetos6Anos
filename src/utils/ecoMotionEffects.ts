import { clamp01, easeOutBack, easeOutCubic, segmentProgress } from "./animationTimeline";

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
    // Emerald glass bottle
    ctx.fillStyle = "#16A34A";
    ctx.strokeStyle = "#0F3D21";
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -s * 0.28, -s * 0.12, s * 0.56, s * 0.72, s * 0.16);
    ctx.fill();
    ctx.stroke();
    // Neck
    drawRoundedRect(ctx, -s * 0.12, -s * 0.56, s * 0.24, s * 0.48, s * 0.06);
    ctx.fill();
    ctx.stroke();
    // Specular shine
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    drawRoundedRect(ctx, -s * 0.16, 0, s * 0.1, s * 0.44, s * 0.05);
    ctx.fill();
  } else if (kind === "plastic") {
    // Yellow/cyan recyclable plastic bottle
    ctx.fillStyle = "#38BDF8";
    ctx.strokeStyle = "#0C4A6E";
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -s * 0.27, -s * 0.14, s * 0.54, s * 0.72, s * 0.14);
    ctx.fill();
    ctx.stroke();
    // Cap
    ctx.fillStyle = "#F59E0B";
    drawRoundedRect(ctx, -s * 0.15, -s * 0.52, s * 0.3, s * 0.22, s * 0.05);
    ctx.fill();
    ctx.stroke();
    // Label band
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(-s * 0.25, s * 0.08, s * 0.5, s * 0.22);
  } else if (kind === "paper") {
    // Crisp folded paper sheet with lines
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
    // Warm kraft cardboard box
    ctx.fillStyle = "#D97706";
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -s * 0.4, -s * 0.34, s * 0.8, s * 0.68, s * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FDE68A";
    ctx.fillRect(-s * 0.1, -s * 0.34, s * 0.2, s * 0.68);
  } else {
    // Crumpled green/white eco-trash ball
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
  const eased = easeOutCubic(t);
  const alpha = (1 - t) * 0.92;

  ctx.save();
  ctx.translate(x, y);

  // Expanding halo ring
  ctx.globalAlpha = alpha * 0.65;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, (1 - t) * 5.5);
  ctx.beginPath();
  ctx.arc(0, 0, radius * (0.25 + eased * 0.9), 0, Math.PI * 2);
  ctx.stroke();

  // 8 flying kinetic rays & dots
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI * 2) / 8 + 0.2;
    const r0 = radius * (0.2 + eased * 0.45);
    const r1 = radius * (0.4 + eased * 0.95);
    ctx.strokeStyle = i % 2 === 0 ? color : "#FACC15";
    ctx.lineWidth = 3.2 * (1 - t * 0.5);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
    ctx.lineTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Animates a recyclable object flying in a lively parabolic arc into a recycling bin,
 * followed by a sparkling eco-burst when it lands!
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
    progress: number; // global slide progress 0..1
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

  if (progress >= startAt && progress <= flightEnd) {
    const t = easeOutCubic(flightT);
    const x = startX + (endX - startX) * t;
    const y =
      startY + (endY - startY) * t - Math.sin(flightT * Math.PI) * peakLift;

    // Dotted trajectory trail behind the item
    ctx.save();
    for (let i = 1; i <= 4; i++) {
      const bt = Math.max(0, flightT - i * 0.06);
      const bte = easeOutCubic(bt);
      const tx = startX + (endX - startX) * bte;
      const ty =
        startY + (endY - startY) * bte - Math.sin(bt * Math.PI) * peakLift;
      ctx.globalAlpha = (1 - i * 0.2) * 0.5 * Math.sin(flightT * Math.PI);
      ctx.fillStyle = burstColor;
      ctx.beginPath();
      ctx.arc(tx, ty, 5 - i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Flying item with lively tumble & scale shrink as it enters bin slot
    const scale =
      flightT < 0.18
        ? easeOutBack(flightT / 0.18, 1.4)
        : flightT > 0.82
          ? Math.max(0.25, 1 - (flightT - 0.82) / 0.22)
          : 1;
    const alpha =
      flightT < 0.1
        ? flightT / 0.1
        : flightT > 0.88
          ? Math.max(0, 1 - (flightT - 0.88) / 0.12)
          : 1;

    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(x, y);
    ctx.rotate(flightT * Math.PI * 2.1);
    ctx.scale(scale, scale);
    drawRecyclableGlyph(ctx, kind, size);
    ctx.restore();
  }

  if (burstT > 0 && burstT < 1) {
    drawImpactBurst(ctx, endX, endY, burstT, burstColor, size * 1.25);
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

    // Arrowhead at end of arc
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
 * Draws a charming animated paper airplane gliding along a curved flight path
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

  const t = (progress * 1.15 + phaseOffset) % 1;
  const pointAt = (u: number) => ({
    x: (startX + (endX - startX) * u) * w,
    y: (startY + (endY - startY) * u - Math.sin(u * Math.PI) * arcY) * h,
  });

  const curr = pointAt(t);
  const prev = pointAt(Math.max(0, t - 0.02));
  const angle = Math.atan2(curr.y - prev.y, curr.x - prev.x);
  const fade = Math.sin(t * Math.PI);

  if (fade <= 0.03) return;

  // Dashed curved wind trail
  ctx.save();
  ctx.globalAlpha = fade * 0.65;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const u = Math.max(0, t - (1 - i / steps) * 0.24);
    const p = pointAt(u);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();

  // Paper plane body
  ctx.save();
  ctx.globalAlpha = Math.min(1, fade * 1.6);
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

  // Inner crease line
  ctx.strokeStyle = "#93C5FD";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size * 0.55, 0);
  ctx.lineTo(-size * 0.25, 0);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a fluttering 2D eco-butterfly moving gently across nature posters.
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
  const flap = 0.35 + Math.abs(Math.sin(timePhase * 18)) * 0.65;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(Math.sin(timePhase * 5) * 0.28);

  // Left & right wings with animated wing-flap squash
  ctx.fillStyle = wingColor;
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 1.6;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir * flap, 1);
    ctx.beginPath();
    ctx.ellipse(size * 0.48, -size * 0.22, size * 0.52, size * 0.36, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(size * 0.36, size * 0.24, size * 0.36, size * 0.26, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Body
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
  const t = segmentProgress(progress, startAt, startAt + 0.12);
  if (t <= 0.01) return;
  const scale = easeOutBack(t, 1.7);
  const pulse =
    progress > startAt + 0.12
      ? 1 + Math.sin((progress - startAt) * 14) * 0.06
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
 * Draws rising floating mini hearts & emerald leaves (ideal for Earth-in-hands poster).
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
    { dx: -0.13, speed: 0.9, phase: 0.05, kind: "heart", color: "#EF4444" },
    { dx: 0.12, speed: 0.85, phase: 0.28, kind: "leaf", color: "#10B981" },
    { dx: -0.04, speed: 1.0, phase: 0.5, kind: "leaf", color: "#22C55E" },
    { dx: 0.17, speed: 0.78, phase: 0.72, kind: "heart", color: "#F59E0B" },
    { dx: -0.18, speed: 0.82, phase: 0.88, kind: "leaf", color: "#0EA5E9" },
  ];

  items.forEach((item, idx) => {
    const cycle = (progress * item.speed * 1.45 + item.phase) % 1;
    const alpha = Math.sin(cycle * Math.PI) * 0.88;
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

  for (let i = 0; i < 22; i++) {
    const seed = (i * 0.37) % 1;
    const cycle = (progress * (0.65 + (i % 5) * 0.14) + seed) % 1;
    const x = ((i * 73 + 41) % 100) / 100 * w + Math.sin(cycle * 9 + i) * 24;
    const y = -30 + cycle * (h + 60);
    const alpha = Math.sin(cycle * Math.PI) * 0.85 * fade;
    if (alpha <= 0.02) continue;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(cycle * Math.PI * 4 + i);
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
  transitionProgress: number // 0..1
) {
  const intensity = Math.sin(transitionProgress * Math.PI);
  if (intensity <= 0.02) return;

  const colors = ["#10B981", "#22D3EE", "#FACC15", "#65A30D", "#38BDF8"];
  const sweepX = w * (1.15 - transitionProgress * 1.3);

  ctx.save();
  for (let i = 0; i < 14; i++) {
    const rowY = ((i + 0.5) / 14) * h;
    const jitterX = Math.sin(i * 2.1) * 58;
    const x = sweepX + jitterX;
    const y = rowY + Math.cos(transitionProgress * Math.PI * 2 + i) * 26;
    const scale = 0.8 + (i % 3) * 0.35;

    ctx.save();
    ctx.globalAlpha = intensity * 0.9;
    ctx.translate(x, y);
    ctx.rotate(transitionProgress * Math.PI * 2.5 + i);
    ctx.scale(scale, scale);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
