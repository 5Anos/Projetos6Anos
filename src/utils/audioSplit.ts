/**
 * Pure PCM silence-valley detector used to split a multi-slide PT-PT narration
 * AudioBuffer into per-slide segments right inside the natural spoken pauses.
 */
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
    for (let k = Math.max(0, f - halfWin); k <= Math.min(frameCount - 1, f + halfWin); k++) {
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

    const minAllowed = Math.max(prevCut + 1.2, expectedSec - 2.4);
    const maxAllowed = Math.min(
      totalDuration - remainingSlides * 1.2,
      expectedSec + 2.4
    );

    if (maxAllowed <= minAllowed) {
      cuts.push(Math.max(prevCut + 0.5, Math.min(totalDuration - 0.5, expectedSec)));
      continue;
    }

    const startFrame = Math.max(0, Math.floor(minAllowed / frameSec));
    const endFrame = Math.min(frameCount - 1, Math.ceil(maxAllowed / frameSec));

    let bestFrame = Math.round(expectedSec / frameSec);
    let bestScore = Number.POSITIVE_INFINITY;

    for (let f = startFrame; f <= endFrame; f++) {
      const t = (f + 0.5) * frameSec;
      const distPenalty = (Math.abs(t - expectedSec) / 2.4) * 0.06;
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

  const fadeSamples = Math.min(Math.floor(sampleRate * 0.015), Math.floor(length / 4));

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
