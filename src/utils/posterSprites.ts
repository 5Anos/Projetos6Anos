export type RgbColor = [number, number, number];

export type CropBox = {
  /** Normalized 0..1 coordinates relative to source poster */
  x: number;
  y: number;
  w: number;
  h: number;
};

export type PosterSpriteKey =
  | "atencao"
  | "megaphone"
  | "line1"
  | "line2"
  | "line3"
  | "girl"
  | "bins";

export type ExtractedSprite = {
  key: PosterSpriteKey;
  canvas: HTMLCanvasElement;
  box: CropBox;
};

export type PosterAssets = {
  sourceWidth: number;
  sourceHeight: number;
  originalCanvas: HTMLCanvasElement;
  cleanBackdropCanvas: HTMLCanvasElement;
  sprites: Record<PosterSpriteKey, ExtractedSprite>;
  gradientStops: string[];
};

export const POSTER_CROP_BOXES: Record<PosterSpriteKey, CropBox> = {
  atencao: { x: 0.145, y: 0.068, w: 0.525, h: 0.128 },
  megaphone: { x: 0.668, y: 0.078, w: 0.252, h: 0.175 },
  line1: { x: 0.175, y: 0.255, w: 0.72, h: 0.066 },
  line2: { x: 0.245, y: 0.32, w: 0.515, h: 0.056 },
  line3: { x: 0.235, y: 0.376, w: 0.525, h: 0.062 },
  girl: { x: 0.345, y: 0.452, w: 0.425, h: 0.332 },
  bins: { x: 0.195, y: 0.76, w: 0.585, h: 0.218 },
};

/**
 * Computes Euclidean distance between two RGB triples.
 */
export function rgbDistance(a: RgbColor, b: RgbColor): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Flood-fills exterior background pixels (starting from image borders) to alpha 0.
 * Preserves enclosed white details (e.g. recycling symbols inside bins or eye highlights).
 * Optionally matches per-column gradient colors for elements extending over the bottom frame.
 */
export function floodFillBackgroundToAlpha(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: {
    whiteThreshold?: number;
    columnBgColors?: RgbColor[];
    bgColorTolerance?: number;
    featherEdges?: boolean;
  }
): Uint8ClampedArray {
  const whiteThreshold = options?.whiteThreshold ?? 234;
  const columnBgColors = options?.columnBgColors;
  const bgColorTolerance = options?.bgColorTolerance ?? 42;
  const featherEdges = options?.featherEdges ?? true;

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const removed = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const isBackgroundPixel = (x: number, y: number): boolean => {
    const idx = (y * width + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a < 10) return true;

    // Pure / near-white interior card background
    if (r >= whiteThreshold && g >= whiteThreshold && b >= whiteThreshold) {
      return true;
    }

    // Optional horizontal-gradient frame matching (for bottom of bins)
    if (columnBgColors && columnBgColors[x]) {
      const dist = rgbDistance([r, g, b], columnBgColors[x]);
      if (dist <= bgColorTolerance) {
        return true;
      }
    }

    return false;
  };

  const enqueueIfBg = (x: number, y: number) => {
    const pIdx = y * width + x;
    if (visited[pIdx]) return;
    visited[pIdx] = 1;
    if (isBackgroundPixel(x, y)) {
      removed[pIdx] = 1;
      queue[tail++] = pIdx;
    }
  };

  // Seed all 4 border edges
  for (let x = 0; x < width; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(width - 1, y);
  }

  // BFS 4-neighbor expansion
  while (head < tail) {
    const current = queue[head++];
    const cx = current % width;
    const cy = (current - cx) / width;

    if (cx > 0) enqueueIfBg(cx - 1, cy);
    if (cx < width - 1) enqueueIfBg(cx + 1, cy);
    if (cy > 0) enqueueIfBg(cx, cy - 1);
    if (cy < height - 1) enqueueIfBg(cx, cy + 1);
  }

  // Clear removed pixels
  for (let i = 0; i < totalPixels; i++) {
    if (removed[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Soft 1-pixel anti-alias fringe softening against white halos
  if (featherEdges) {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const pIdx = y * width + x;
        if (removed[pIdx]) continue;
        const touchesRemoved =
          removed[pIdx - 1] ||
          removed[pIdx + 1] ||
          removed[pIdx - width] ||
          removed[pIdx + width];
        if (!touchesRemoved) continue;

        const idx = pIdx * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const minCh = Math.min(r, g, b);
        if (minCh > 205) {
          const factor = Math.max(0, (whiteThreshold - minCh) / (whiteThreshold - 205));
          data[idx + 3] = Math.round(data[idx + 3] * factor);
        }
      }
    }
  }

  return data;
}

/**
 * Samples horizontal gradient stops across the top strip of the uploaded poster.
 */
function sampleGradientRow(
  ctx: CanvasRenderingContext2D,
  width: number
): { rowColors: RgbColor[]; stops: string[] } {
  const rowImage = ctx.getImageData(0, 6, width, 1).data;
  const rowColors: RgbColor[] = new Array(width);
  for (let x = 0; x < width; x++) {
    const i = x * 4;
    rowColors[x] = [rowImage[i], rowImage[i + 1], rowImage[i + 2]];
  }

  const stopCount = 6;
  const stops: string[] = [];
  for (let s = 0; s < stopCount; s++) {
    const x = Math.min(width - 1, Math.round((s / (stopCount - 1)) * (width - 1)));
    const [r, g, b] = rowColors[x];
    stops.push(`rgb(${r}, ${g}, ${b})`);
  }

  return { rowColors, stops };
}

/**
 * Builds a clean white-card + exact gradient-frame backdrop from the original poster
 * so every animated element can enter, bounce, and settle with zero ghost artifacts.
 */
function buildCleanBackdrop(
  sourceCanvas: HTMLCanvasElement,
  gradientStops: string[]
): HTMLCanvasElement {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const backdrop = document.createElement("canvas");
  backdrop.width = w;
  backdrop.height = h;
  const ctx = backdrop.getContext("2d");
  if (!ctx) return backdrop;

  // 1. Paint exact horizontal gradient sampled from the uploaded poster
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  gradientStops.forEach((color, idx) => {
    grad.addColorStop(idx / Math.max(1, gradientStops.length - 1), color);
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 2. Draw exact white rounded card silhouette matching the original poster
  const left = w * 0.088;
  const top = h * 0.05;
  const cardW = w * 0.838;
  const cardH = h * 0.904;
  const radius = w * 0.115;

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(left + radius, top);
  ctx.lineTo(left + cardW - radius, top);
  ctx.quadraticCurveTo(left + cardW, top, left + cardW, top + radius);
  ctx.lineTo(left + cardW, top + cardH - radius);
  ctx.quadraticCurveTo(
    left + cardW,
    top + cardH,
    left + cardW - radius,
    top + cardH
  );
  ctx.lineTo(left + radius, top + cardH);
  ctx.quadraticCurveTo(left, top + cardH, left, top + cardH - radius);
  ctx.lineTo(left, top + radius);
  ctx.quadraticCurveTo(left, top, left + radius, top);
  ctx.closePath();
  ctx.fill();

  return backdrop;
}

/**
 * Extracts crisp alpha-masked sprites directly from the user's uploaded poster image.
 */
export function extractPosterAssets(
  img: HTMLImageElement,
  workWidth = 960
): PosterAssets {
  const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
  const w = workWidth;
  const h = Math.round(workWidth * aspect);

  const originalCanvas = document.createElement("canvas");
  originalCanvas.width = w;
  originalCanvas.height = h;
  const origCtx = originalCanvas.getContext("2d", { willReadFrequently: true });
  if (!origCtx) {
    throw new Error("Não foi possível inicializar o contexto gráfico 2D.");
  }
  origCtx.drawImage(img, 0, 0, w, h);

  const { rowColors, stops } = sampleGradientRow(origCtx, w);
  const cleanBackdropCanvas = buildCleanBackdrop(originalCanvas, stops);

  const spriteKeys = Object.keys(POSTER_CROP_BOXES) as PosterSpriteKey[];
  const sprites = {} as Record<PosterSpriteKey, ExtractedSprite>;

  for (const key of spriteKeys) {
    const box = POSTER_CROP_BOXES[key];
    const sx = Math.max(0, Math.floor(box.x * w));
    const sy = Math.max(0, Math.floor(box.y * h));
    const sw = Math.min(w - sx, Math.ceil(box.w * w));
    const sh = Math.min(h - sy, Math.ceil(box.h * h));

    const spriteCanvas = document.createElement("canvas");
    spriteCanvas.width = sw;
    spriteCanvas.height = sh;
    const sCtx = spriteCanvas.getContext("2d", { willReadFrequently: true });
    if (sCtx) {
      sCtx.drawImage(originalCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      const imgData = sCtx.getImageData(0, 0, sw, sh);

      const useGradientKey = key === "bins";
      const columnBgColors = useGradientKey
        ? rowColors.slice(sx, sx + sw)
        : undefined;

      floodFillBackgroundToAlpha(imgData.data, sw, sh, {
        whiteThreshold: key === "megaphone" ? 238 : 232,
        columnBgColors,
        bgColorTolerance: 44,
        featherEdges: true,
      });

      sCtx.putImageData(imgData, 0, 0);
    }

    sprites[key] = {
      key,
      canvas: spriteCanvas,
      box,
    };
  }

  return {
    sourceWidth: w,
    sourceHeight: h,
    originalCanvas,
    cleanBackdropCanvas,
    sprites,
    gradientStops: stops,
  };
}
