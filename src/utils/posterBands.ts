import type { SlideZone, ZoneLiveMotion, ZoneMotionType } from "../data/videoSlides";

export type KineticPosterLayers = {
  /** Soft-focus ambient canvas derived from the poster's exact palette/texture */
  ambientBackdrop: HTMLCanvasElement;
  /** Soft-feathered band canvases for seamless multi-part choreography */
  bandCanvases: HTMLCanvasElement[];
  /** Exact normalized source/destination vertical rects for each feathered band canvas */
  bandRects: Array<{ yRatio: number; hRatio: number }>;
  /** Auto-detected visual zones corresponding 1:1 to bandCanvases */
  bands: SlideZone[];
};

/**
 * Pure algorithm that scans a poster's vertical row-edge-energy profile and picks
 * natural low-complexity horizontal cut lines between visual blocks (header, middle
 * illustration/message, and bottom action/footer) without slicing through text lines.
 */
export function detectSmartHorizontalCuts(
  rowEnergies: Float32Array | number[],
  bandCount: 3 | 4 = 3
): number[] {
  const n = rowEnergies.length;
  if (n < 16) {
    return bandCount === 3 ? [0, 0.29, 0.7, 1] : [0, 0.27, 0.54, 0.78, 1];
  }

  // Smooth over a 5-row window to locate clean breathing gutters rather than 1px gaps inside letters
  const smooth = new Float32Array(n);
  for (let y = 0; y < n; y++) {
    let acc = 0;
    let count = 0;
    for (let k = Math.max(0, y - 2); k <= Math.min(n - 1, y + 2); k++) {
      acc += rowEnergies[k];
      count++;
    }
    smooth[y] = acc / Math.max(1, count);
  }

  let maxE = 1e-6;
  for (let y = 0; y < n; y++) {
    if (smooth[y] > maxE) maxE = smooth[y];
  }

  const targetWindows: Array<[number, number, number]> =
    bandCount === 3
      ? [
          [0.2, 0.29, 0.38],
          [0.64, 0.72, 0.82],
        ]
      : [
          [0.19, 0.27, 0.36],
          [0.44, 0.53, 0.62],
          [0.7, 0.77, 0.85],
        ];

  const cuts: number[] = [0];
  for (const [minR, targetR, maxR] of targetWindows) {
    const startY = Math.max(
      Math.floor((cuts[cuts.length - 1] + 0.14) * n),
      Math.floor(minR * n)
    );
    const endY = Math.min(n - Math.floor(0.12 * n), Math.ceil(maxR * n));
    if (endY <= startY) {
      cuts.push(Math.round(targetR * 1000) / 1000);
      continue;
    }

    let bestY = Math.round(targetR * n);
    let bestScore = Number.POSITIVE_INFINITY;
    const span = Math.max(1, (maxR - minR) * n);

    for (let y = startY; y <= endY; y++) {
      const normEnergy = smooth[y] / maxE;
      const distPenalty = (Math.abs(y - targetR * n) / span) * 0.22;
      const score = normEnergy + distPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestY = y;
      }
    }
    cuts.push(Math.round((bestY / n) * 1000) / 1000);
  }
  cuts.push(1);
  return cuts;
}

/**
 * Converts normalized horizontal cut boundaries into choreographed 4-act SlideZones
 * with varied entrances and continuous living motion inspired by 6A Slide 1.
 */
export function buildBandsFromCuts(
  cuts: number[],
  variantSeed = 0
): SlideZone[] {
  const count = Math.max(1, cuts.length - 1);
  const motionPatterns: ZoneMotionType[][] = [
    ["drop", "pop", "slideUp", "slideLeft"],
    ["drop", "slideLeft", "slideUp", "pop"],
    ["drop", "slideRight", "slideUp", "pop"],
    ["drop", "zoomSpin", "slideUp", "slideRight"],
  ];
  const livePatterns: ZoneLiveMotion[][] = [
    ["pulse", "sway", "bounce", "hop"],
    ["pulse", "hop", "sway", "wiggle"],
    ["pulse", "bounce", "hop", "sway"],
  ];

  const motions = motionPatterns[Math.abs(variantSeed) % motionPatterns.length];
  const lives = livePatterns[Math.abs(variantSeed) % livePatterns.length];

  const zones: SlideZone[] = [];
  for (let i = 0; i < count; i++) {
    const y = cuts[i];
    const nextY = cuts[i + 1];
    const h = Math.max(0.05, Math.round((nextY - y) * 1000) / 1000);
    const step = count <= 3 ? 0.125 : 0.11;
    const enterStart = Math.round((0.02 + i * step) * 1000) / 1000;
    const enterEnd = Math.round(Math.min(0.52, enterStart + 0.175) * 1000) / 1000;

    zones.push({
      x: 0,
      y,
      w: 1,
      h,
      enterStart,
      enterEnd,
      motion: motions[i % motions.length],
      liveMotion: lives[i % lives.length],
    });
  }
  return zones;
}

/**
 * Extracts a lightweight vertical edge-energy profile from an image element on an
 * offscreen canvas, synthesizes a soft color-matched ambient backdrop, and renders
 * gently feathered band canvases so every kinetic poster animates part-by-part
 * with zero harsh seams and zero cropped text.
 */
export function buildKineticPosterLayers(
  img: HTMLImageElement,
  fallbackBg: string,
  variantSeed = 0
): KineticPosterLayers | undefined {
  try {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (natW < 16 || natH < 16) return undefined;

    // 1. Sample vertical edge energy on a fast 128x180 luminance grid
    const sw = 128;
    const sh = 180;
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = sw;
    sampleCanvas.height = sh;
    const sCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!sCtx) return undefined;
    sCtx.drawImage(img, 0, 0, sw, sh);
    const pixels = sCtx.getImageData(0, 0, sw, sh).data;

    const luma = new Float32Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) {
      const idx = i * 4;
      luma[i] =
        pixels[idx] * 0.299 + pixels[idx + 1] * 0.587 + pixels[idx + 2] * 0.114;
    }

    const rowEnergies = new Float32Array(sh);
    for (let y = 1; y < sh - 1; y++) {
      let rowSum = 0;
      const rowOff = y * sw;
      for (let x = 2; x < sw - 2; x++) {
        const dx = Math.abs(luma[rowOff + x + 1] - luma[rowOff + x - 1]);
        const dy = Math.abs(luma[rowOff + sw + x] - luma[rowOff - sw + x]);
        rowSum += dx + dy;
      }
      rowEnergies[y] = rowSum / (sw - 4);
    }
    rowEnergies[0] = rowEnergies[1];
    rowEnergies[sh - 1] = rowEnergies[sh - 2];

    const cuts = detectSmartHorizontalCuts(rowEnergies, 3);
    const bands = buildBandsFromCuts(cuts, variantSeed);

    // 2. Synthesize an exact-tone soft-focus ambient backdrop matching the poster's exact palette
    const ambW = 144;
    const ambH = Math.max(144, Math.round((natH / natW) * ambW));
    const ambientBackdrop = document.createElement("canvas");
    ambientBackdrop.width = ambW;
    ambientBackdrop.height = ambH;
    const aCtx = ambientBackdrop.getContext("2d");
    if (aCtx) {
      aCtx.fillStyle = fallbackBg;
      aCtx.fillRect(0, 0, ambW, ambH);
      aCtx.save();
      aCtx.filter = "blur(18px)";
      aCtx.drawImage(img, -16, -16, ambW + 32, ambH + 32);
      aCtx.restore();
    }

    // 3. Render generously feathered crisp band canvases at display resolution (max 720px wide)
    const workW = Math.min(720, natW);
    const workH = Math.round((natH / natW) * workW);
    const featherPx = 14;

    const bandRects: Array<{ yRatio: number; hRatio: number }> = [];
    const bandCanvases = bands.map((band, idx) => {
      const topPad = idx === 0 ? 0 : featherPx;
      const botPad = idx === bands.length - 1 ? 0 : featherPx;
      const rawY = Math.round(band.y * workH);
      const rawH = Math.max(8, Math.round(band.h * workH));

      const cropY = Math.max(0, rawY - topPad);
      const cropBottom = Math.min(workH, rawY + rawH + botPad);
      const cropH = Math.max(8, cropBottom - cropY);
      bandRects.push({
        yRatio: cropY / workH,
        hRatio: cropH / workH,
      });

      const c = document.createElement("canvas");
      c.width = workW;
      c.height = cropH;
      const bCtx = c.getContext("2d");
      if (bCtx) {
        const srcY = (cropY / workH) * natH;
        const srcH = (cropH / workH) * natH;
        bCtx.drawImage(img, 0, srcY, natW, srcH, 0, 0, workW, cropH);

        // Gently feather only internal seams so adjacent moving bands blend invisibly
        if (topPad > 0 || botPad > 0) {
          bCtx.save();
          bCtx.globalCompositeOperation = "destination-in";
          const mask = bCtx.createLinearGradient(0, 0, 0, cropH);
          if (topPad > 0) {
            mask.addColorStop(0, "rgba(0,0,0,0)");
            mask.addColorStop(Math.min(0.45, (topPad * 1.6) / cropH), "rgba(0,0,0,1)");
          } else {
            mask.addColorStop(0, "rgba(0,0,0,1)");
          }
          if (botPad > 0) {
            mask.addColorStop(
              Math.max(0.55, 1 - (botPad * 1.6) / cropH),
              "rgba(0,0,0,1)"
            );
            mask.addColorStop(1, "rgba(0,0,0,0)");
          } else {
            mask.addColorStop(1, "rgba(0,0,0,1)");
          }
          bCtx.fillStyle = mask;
          bCtx.fillRect(0, 0, workW, cropH);
          bCtx.restore();
        }
      }
      return c;
    });

    return {
      ambientBackdrop,
      bandCanvases,
      bandRects,
      bands,
    };
  } catch {
    return undefined;
  }
}
