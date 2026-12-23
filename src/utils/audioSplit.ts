/**
 * Pure PCM silence-valley detector and speech-envelope analyzer used to:
 * 1) Split a multi-slide PT-PT narration AudioBuffer into per-slide segments
 *    right inside natural spoken pauses.
 * 2) Extract real speech energy envelopes & phrase windows so EcoAnima 2.0
 *    animations synchronize organically with the actual voice cadence.
 */

export type SpeechPhraseWindow = {
  /** Normalized phrase start 0..1 within the clip */
  start: number;
  /** Normalized phrase end 0..1 within the clip */
  end: number;
  /** Normalized timestamp 0..1 of peak vocal emphasis inside this phrase */
  peakAt: number;
  /** Peak normalized energy 0..1 */
  peakEnergy: number;
};

export type SpeechAudioProfile = {
  duration: number;
  /** Smoothed normalized speech energy curve (0..1) across evenly spaced bins */
  envelope: number[];
  /** Detected active speech phrases within the clip */
  phraseWindows: SpeechPhraseWindow[];
  /** Normalized timestamp 0..1 of the strongest vocal climax */
  climaxProgress: number;
  /** Mean speech activity 0..1 */
  averageEnergy: number;
};

export function findSilenceSplitPoints(
  samples: Float32Array,
  sampleRate: number,
  weights: number[]
): number[] {
  const totalDuration = samples.length / Math.max(1, sampleRate);
  if (weights.length <= 1 || samples.length === 0 || totalDuration <= 0) {
    return [0, totalDuration];
  }

  const frameSec = 0.02; // 20ms analysis hop
  const frameLen = Math.max(1, Math.floor(sampleRate * frameSec));
  const frameCount = Math.max(1, Math.floor(samples.length / frameLen));
  const rms = new Float32Array(frameCount);

  let maxRms = 0.0001;
  for (let f = 0; f < frameCount; f++) {
    let sumSq = 0;
    const start = f * frameLen;
    const end = Math.min(samples.length, start + frameLen);
    for (let i = start; i < end; i++) {
      const s = samples[i];
      sumSq += s * s;
    }
    const val = Math.sqrt(sumSq / Math.max(1, end - start));
    rms[f] = val;
    if (val > maxRms) maxRms = val;
  }

  // Normalize RMS to 0..1 and smooth over 140ms (7 frames) to locate real inter-sentence pauses
  const smooth = new Float32Array(frameCount);
  const halfWin = 3;
  for (let f = 0; f < frameCount; f++) {
    let acc = 0;
    let count = 0;
    for (
      let k = Math.max(0, f - halfWin);
      k <= Math.min(frameCount - 1, f + halfWin);
      k++
    ) {
      acc += rms[k] / maxRms;
      count++;
    }
    smooth[f] = acc / Math.max(1, count);
  }

  const totalWeight = weights.reduce((s, w) => s + Math.max(1, w), 0);
  const cuts: number[] = [0];
  let cumWeight = 0;

  for (let b = 0; b < weights.length - 1; b++) {
    cumWeight += Math.max(1, weights[b]);
    const expectedSec = (cumWeight / totalWeight) * totalDuration;
    const prevCut = cuts[cuts.length - 1];
    const remainingSlides = weights.length - 1 - b;

    const searchRadius = Math.max(2.4, Math.min(4.2, totalDuration * 0.065));
    const minAllowed = Math.max(prevCut + 1.0, expectedSec - searchRadius);
    const maxAllowed = Math.min(
      totalDuration - remainingSlides * 1.0,
      expectedSec + searchRadius
    );

    if (maxAllowed <= minAllowed) {
      cuts.push(
        Math.max(prevCut + 0.5, Math.min(totalDuration - 0.5, expectedSec))
      );
      continue;
    }

    const startFrame = Math.max(0, Math.floor(minAllowed / frameSec));
    const endFrame = Math.min(frameCount - 1, Math.ceil(maxAllowed / frameSec));

    let bestFrame = Math.round(expectedSec / frameSec);
    let bestScore = Number.POSITIVE_INFINITY;

    for (let f = startFrame; f <= endFrame; f++) {
      const t = (f + 0.5) * frameSec;
      const distPenalty = (Math.abs(t - expectedSec) / searchRadius) * 0.055;
      const score = smooth[f] + distPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestFrame = f;
      }
    }

    const chosenSec = Math.round((bestFrame + 0.5) * frameSec * 1000) / 1000;
    cuts.push(Math.max(prevCut + 0.5, Math.min(totalDuration - 0.5, chosenSec)));
  }

  cuts.push(totalDuration);
  return cuts;
}

/**
 * Resolves exact per-slide cut points (length = weights.length + 1).
 * When acoustically verified `prebuiltCuts` are provided for a prebuilt class MP3,
 * uses those exact boundaries (clamped safely to `0..totalDuration`) so narration
 * never drifts or spills across adjacent posters. Falls back to silence-valley
 * detection only for dynamically generated audio without prebuilt cuts.
 */
export function resolveSlideCutPoints(
  samples: Float32Array,
  sampleRate: number,
  weights: number[],
  prebuiltCuts?: readonly number[]
): number[] {
  const totalDuration = samples.length / Math.max(1, sampleRate);
  if (weights.length <= 1 || samples.length === 0 || totalDuration <= 0) {
    return [0, totalDuration];
  }

  if (
    prebuiltCuts &&
    prebuiltCuts.length === weights.length + 1 &&
    prebuiltCuts.every((v) => typeof v === "number" && Number.isFinite(v))
  ) {
    const clamped: number[] = [0];
    let valid = true;
    for (let i = 1; i < prebuiltCuts.length - 1; i++) {
      const val = Math.max(0, Math.min(totalDuration, prebuiltCuts[i]));
      if (val <= clamped[clamped.length - 1] + 0.25 || val >= totalDuration - 0.25) {
        valid = false;
        break;
      }
      clamped.push(Math.round(val * 1000) / 1000);
    }
    if (valid) {
      clamped.push(Math.round(totalDuration * 1000) / 1000);
      return clamped;
    }
  }

  return findSilenceSplitPoints(samples, sampleRate, weights);
}

/**
 * Trims excess dead silence at the start and end of a single slide's audio slice
 * while preserving a clean breath pad (`padSec`) on both sides so no consonant or
 * final syllable is ever clipped and no long silent pause delays the next poster.
 */
export function trimAudioSegmentBounds(
  samples: Float32Array,
  sampleRate: number,
  startSec: number,
  endSec: number,
  padSec = 0.045
): { startSec: number; endSec: number } {
  const totalDuration = samples.length / Math.max(1, sampleRate);
  const safeStart = Math.max(0, Math.min(totalDuration, startSec));
  const safeEnd = Math.max(safeStart, Math.min(totalDuration, endSec));
  if (safeEnd - safeStart <= 0.2 || samples.length === 0) {
    return { startSec: safeStart, endSec: safeEnd };
  }

  const startSample = Math.floor(safeStart * sampleRate);
  const endSample = Math.min(samples.length, Math.ceil(safeEnd * sampleRate));
  const hopSamples = Math.max(1, Math.floor(sampleRate * 0.01)); // 10ms frames
  const frameCount = Math.floor((endSample - startSample) / hopSamples);
  if (frameCount < 4) {
    return { startSec: safeStart, endSec: safeEnd };
  }

  const rms = new Float32Array(frameCount);
  let maxRms = 0;
  for (let f = 0; f < frameCount; f++) {
    let sumSq = 0;
    const base = startSample + f * hopSamples;
    const stop = Math.min(endSample, base + hopSamples);
    for (let i = base; i < stop; i++) {
      const s = samples[i];
      sumSq += s * s;
    }
    const v = Math.sqrt(sumSq / Math.max(1, stop - base));
    rms[f] = v;
    if (v > maxRms) maxRms = v;
  }

  if (maxRms < 0.002) {
    return { startSec: safeStart, endSec: safeEnd };
  }

  // Conservative low threshold (2.2% of segment peak) so soft initial/final consonants stay intact
  const threshold = Math.min(0.012, maxRms * 0.022);
  let firstActive = 0;
  while (firstActive < frameCount - 1 && rms[firstActive] < threshold) {
    firstActive++;
  }
  let lastActive = frameCount - 1;
  while (lastActive > firstActive && rms[lastActive] < threshold) {
    lastActive--;
  }

  const trimmedStart = Math.max(
    safeStart,
    safeStart + firstActive * 0.01 - padSec
  );
  const trimmedEnd = Math.min(
    safeEnd,
    safeStart + (lastActive + 1) * 0.01 + padSec
  );

  if (trimmedEnd - trimmedStart < 0.35) {
    return { startSec: safeStart, endSec: safeEnd };
  }

  return {
    startSec: Math.round(trimmedStart * 1000) / 1000,
    endSec: Math.round(trimmedEnd * 1000) / 1000,
  };
}

/**
 * Extracts a normalized, smoothed speech energy envelope and active phrase windows
 * from a single slide's voice AudioBuffer PCM channel. Pure and deterministic.
 */
export function extractSpeechEnvelope(
  samples: Float32Array,
  sampleRate: number,
  bins = 48
): SpeechAudioProfile {
  const safeBins = Math.max(8, Math.min(256, Math.round(bins)));
  const duration = samples.length / Math.max(1, sampleRate);

  if (samples.length === 0 || duration <= 0) {
    return {
      duration: 0,
      envelope: new Array<number>(safeBins).fill(0),
      phraseWindows: [],
      climaxProgress: 0.5,
      averageEnergy: 0,
    };
  }

  const rawRms = new Array<number>(safeBins).fill(0);
  const binSpan = samples.length / safeBins;

  for (let b = 0; b < safeBins; b++) {
    const start = Math.floor(b * binSpan);
    const end = Math.min(samples.length, Math.max(start + 1, Math.floor((b + 1) * binSpan)));
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      const s = samples[i];
      sumSq += s * s;
    }
    rawRms[b] = Math.sqrt(sumSq / Math.max(1, end - start));
  }

  // Normalize against the 92nd percentile so isolated plosives don't flatten normal speech
  const sorted = [...rawRms].sort((a, b) => a - b);
  const p92 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.92))] ?? 0;
  const maxVal = sorted[sorted.length - 1] ?? 0;
  const refPeak = Math.max(0.0001, p92 > 0.0005 ? p92 : maxVal);

  const norm = rawRms.map((v) => Math.min(1, v / refPeak));

  // 3-tap binomial smoothing [0.25, 0.5, 0.25] for fluid visual reaction
  const envelope = norm.map((v, i) => {
    const prev = norm[Math.max(0, i - 1)];
    const next = norm[Math.min(norm.length - 1, i + 1)];
    return Math.round((prev * 0.25 + v * 0.5 + next * 0.25) * 1000) / 1000;
  });

  // Detect active vocal phrase windows (threshold >= 0.20)
  const threshold = 0.2;
  const rawWindows: Array<{ startBin: number; endBin: number }> = [];
  let inPhrase = false;
  let curStart = 0;

  for (let b = 0; b < safeBins; b++) {
    if (envelope[b] >= threshold && !inPhrase) {
      inPhrase = true;
      curStart = b;
    } else if (envelope[b] < threshold && inPhrase) {
      inPhrase = false;
      rawWindows.push({ startBin: curStart, endBin: b - 1 });
    }
  }
  if (inPhrase) {
    rawWindows.push({ startBin: curStart, endBin: safeBins - 1 });
  }

  // Merge single-bin micro-pauses inside the same spoken phrase
  const merged: Array<{ startBin: number; endBin: number }> = [];
  for (const w of rawWindows) {
    const prev = merged[merged.length - 1];
    if (prev && w.startBin - prev.endBin <= 2) {
      prev.endBin = w.endBin;
    } else {
      merged.push({ ...w });
    }
  }

  const phraseWindows: SpeechPhraseWindow[] = merged.map((w) => {
    let peakBin = w.startBin;
    let peakEnergy = 0;
    for (let b = w.startBin; b <= w.endBin; b++) {
      if (envelope[b] > peakEnergy) {
        peakEnergy = envelope[b];
        peakBin = b;
      }
    }
    return {
      start: Math.round((w.startBin / safeBins) * 1000) / 1000,
      end: Math.round(((w.endBin + 1) / safeBins) * 1000) / 1000,
      peakAt: Math.round(((peakBin + 0.5) / safeBins) * 1000) / 1000,
      peakEnergy: Math.round(peakEnergy * 1000) / 1000,
    };
  });

  // Locate primary vocal climax (preferring the heart of the slide 0.15..0.85)
  let climaxBin = Math.floor(safeBins * 0.5);
  let climaxScore = -1;
  for (let b = 0; b < safeBins; b++) {
    const pos = (b + 0.5) / safeBins;
    const centerWeight = pos >= 0.15 && pos <= 0.85 ? 1.12 : 0.85;
    const score = envelope[b] * centerWeight;
    if (score > climaxScore) {
      climaxScore = score;
      climaxBin = b;
    }
  }

  const averageEnergy =
    Math.round(
      (envelope.reduce((acc, v) => acc + v, 0) / Math.max(1, envelope.length)) *
        1000
    ) / 1000;

  return {
    duration: Math.round(duration * 1000) / 1000,
    envelope,
    phraseWindows,
    climaxProgress: Math.round(((climaxBin + 0.5) / safeBins) * 1000) / 1000,
    averageEnergy,
  };
}

/**
 * Samples the speech energy (0..1) smoothly at normalized clip progress (0..1).
 * Falls back gracefully to a natural rhythmic phrasing curve when no audio buffer is loaded.
 */
export function sampleSpeechEnergy(
  profile: SpeechAudioProfile | null | undefined,
  progress: number
): number {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  if (!profile || profile.envelope.length === 0) {
    // Graceful organic fallback cadence when previewing before audio decode
    const fadeIn = Math.min(1, p / 0.1);
    const fadeOut = Math.min(1, (1 - p) / 0.12);
    const cadence = 0.45 + 0.35 * Math.sin(p * Math.PI * 5);
    return Math.max(0, Math.min(1, cadence * fadeIn * fadeOut));
  }

  const maxIdx = profile.envelope.length - 1;
  const scaled = p * maxIdx;
  const i0 = Math.floor(scaled);
  const i1 = Math.min(maxIdx, i0 + 1);
  const frac = scaled - i0;
  return profile.envelope[i0] * (1 - frac) + profile.envelope[i1] * frac;
}

/**
 * Slices a Web Audio AudioBuffer between startSec and endSec with a 15ms edge fade
 * so split voice clips never click or pop.
 */
export function sliceAudioBuffer(
  buffer: AudioBuffer,
  startSec: number,
  endSec: number
): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(buffer.length, Math.ceil(endSec * sampleRate));
  const length = Math.max(1, endSample - startSample);

  const sliced = new AudioBuffer({
    length,
    numberOfChannels: buffer.numberOfChannels,
    sampleRate,
  });

  const fadeSamples = Math.min(
    Math.floor(sampleRate * 0.015),
    Math.floor(length / 4)
  );

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch);
    const dst = sliced.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      let sample = src[startSample + i] ?? 0;
      if (fadeSamples > 0) {
        if (i < fadeSamples) {
          sample *= i / fadeSamples;
        } else if (i > length - fadeSamples) {
          sample *= (length - i) / fadeSamples;
        }
      }
      dst[i] = sample;
    }
  }

  return sliced;
}
