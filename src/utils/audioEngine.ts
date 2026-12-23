import type { TransitionType } from "../data/videoSlides";

export type AudioMixSettings = {
  voiceVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
};

export type TimedVoiceClip = {
  id: string;
  startTime: number;
  buffer: AudioBuffer;
};

type ScheduledNode = {
  stop: () => void;
};

/**
 * Web Audio engine synchronizing multi-slide PT-PT voiceovers,
 * transition-aware cinema SFX cues, and a soft eco-marimba instrumental bed
 * with dynamic voice-driven music ducking.
 * Routes all channels to both speakers and a MediaStreamDestination for video export.
 */
export class EcoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;

  private voiceClips: TimedVoiceClip[] = [];
  private activeVoiceSources: Set<AudioBufferSourceNode> = new Set();
  private musicTimer: number | null = null;
  private activeNodes: Set<ScheduledNode> = new Set();
  private mix: AudioMixSettings = {
    voiceVolume: 1,
    sfxVolume: 0.58,
    musicVolume: 0.28,
  };
  private currentSpeechActivity = 0;
  private firedCues: Set<string> = new Set();
  private playbackSessionId = 0;
  private playbackAnchorCtxTime: number | null = null;
  private playbackAnchorOffset = 0;
  private playbackRate = 1;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;

      this.voiceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.voiceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
      if (typeof this.ctx.createMediaStreamDestination === "function") {
        this.mediaDest = this.ctx.createMediaStreamDestination();
        this.masterGain.connect(this.mediaDest);
      }

      this.applyMix();
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public setMix(nextMix: AudioMixSettings) {
    this.mix = nextMix;
    this.applyMix();
  }

  /**
   * Smoothly modulates background music ducking in real time based on the decoded
   * speech envelope (0 = pause between phrases, 1 = active speaking).
   */
  public setSpeechActivity(energy: number) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(energy) ? energy : 0));
    if (Math.abs(clamped - this.currentSpeechActivity) < 0.04) return;
    this.currentSpeechActivity = clamped;
    if (!this.ctx || !this.musicGain) return;
    const hasVoice = this.voiceClips.length > 0 && this.mix.voiceVolume > 0.05;
    // Duck music cleanly during speech (0.28), lift warmly during silent pauses (0.56)
    const duckFactor = hasVoice ? 0.56 - clamped * 0.28 : 0.72;
    this.musicGain.gain.setTargetAtTime(
      this.mix.musicVolume * duckFactor * 0.34,
      this.ctx.currentTime,
      0.12
    );
  }

  private applyMix() {
    if (!this.ctx || !this.voiceGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const hasVoice = this.voiceClips.length > 0 && this.mix.voiceVolume > 0.05;
    const duckFactor = hasVoice
      ? 0.54 - this.currentSpeechActivity * 0.26
      : 0.72;

    this.voiceGain.gain.setTargetAtTime(this.mix.voiceVolume, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.mix.sfxVolume * 0.44, now, 0.04);
    this.musicGain.gain.setTargetAtTime(
      this.mix.musicVolume * duckFactor * 0.34,
      now,
      0.08
    );
  }

  public async decodeAudioArrayBuffer(data: ArrayBuffer): Promise<AudioBuffer> {
    const ctx = this.ensureContext();
    return ctx.decodeAudioData(data.slice(0));
  }

  public async decodeVoiceBase64(base64Wav: string): Promise<AudioBuffer> {
    const ctx = this.ensureContext();
    const binary = window.atob(base64Wav);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return ctx.decodeAudioData(bytes.buffer.slice(0));
  }

  public async loadVoiceBase64(base64Wav: string): Promise<number> {
    const decoded = await this.decodeVoiceBase64(base64Wav);
    this.voiceClips = [{ id: "single", startTime: 0, buffer: decoded }];
    this.applyMix();
    return decoded.duration;
  }

  public setVoiceClips(clips: TimedVoiceClip[]) {
    this.voiceClips = clips;
    this.applyMix();
  }

  public clearVoice() {
    this.stopVoiceOnly();
    this.voiceClips = [];
    this.applyMix();
  }

  public hasVoice(): boolean {
    return this.voiceClips.length > 0;
  }

  public getCaptureStream(): MediaStream | null {
    this.ensureContext();
    return this.mediaDest ? this.mediaDest.stream : null;
  }

  public getPlaybackTime(): number | null {
    if (
      !this.ctx ||
      this.ctx.state !== "running" ||
      this.playbackAnchorCtxTime === null
    ) {
      return null;
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.playbackAnchorCtxTime);
    return this.playbackAnchorOffset + elapsed * this.playbackRate;
  }

  public startPlayback(offsetSec: number, playbackRate = 1) {
    const ctx = this.ensureContext();
    this.stopPlayback();
    this.firedCues.clear();

    const sessionId = ++this.playbackSessionId;
    const safeRate = Math.max(0.25, playbackRate);
    this.playbackRate = safeRate;
    this.playbackAnchorOffset = offsetSec;
    this.playbackAnchorCtxTime = null;

    const scheduleAll = () => {
      if (sessionId !== this.playbackSessionId || !this.ctx) return;
      const baseCtxTime = this.ctx.currentTime + 0.015;
      this.playbackAnchorCtxTime = baseCtxTime;

      // Schedule all slide voiceovers whose audio overlaps or follows offsetSec
      if (this.voiceClips.length > 0 && this.voiceGain) {
        for (const clip of this.voiceClips) {
          const clipEnd = clip.startTime + clip.buffer.duration;
          if (clipEnd <= offsetSec + 0.04) continue;

          const src = this.ctx.createBufferSource();
          src.buffer = clip.buffer;
          src.playbackRate.value = safeRate;
          src.connect(this.voiceGain);

          if (offsetSec >= clip.startTime) {
            const bufferOffset = Math.max(
              0,
              Math.min(offsetSec - clip.startTime, clip.buffer.duration - 0.03)
            );
            src.start(baseCtxTime, bufferOffset);
          } else {
            const delaySec = (clip.startTime - offsetSec) / safeRate;
            src.start(baseCtxTime + delaySec, 0);
          }

          this.activeVoiceSources.add(src);
          src.onended = () => {
            this.activeVoiceSources.delete(src);
          };
        }
      }

      // Start warm eco-marimba instrumental pulse
      this.startMusicLoop(safeRate);
    };

    if (ctx.state === "running") {
      scheduleAll();
    } else {
      void ctx.resume().then(() => {
        scheduleAll();
      });
    }
  }

  public stopPlayback() {
    this.playbackSessionId++;
    this.playbackAnchorCtxTime = null;
    this.stopVoiceOnly();
    this.currentSpeechActivity = 0;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Ignore already-stopped oscillators
      }
    });
    this.activeNodes.clear();
  }

  private stopVoiceOnly() {
    this.activeVoiceSources.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped source
      }
    });
    this.activeVoiceSources.clear();
  }

  /**
   * Triggers tasteful, non-intrusive cinema SFX cues synced to slide entrances,
   * transition families, and visual accents without competing with narration.
   */
  public triggerSlideCues(
    slideIndex: number,
    localProgress: number,
    totalSlides: number,
    transitionType: TransitionType = "organicDissolve"
  ) {
    if (!this.ctx || !this.sfxGain || this.mix.sfxVolume <= 0.01) return;

    const fireOnce = (id: string, threshold: number, fn: () => void) => {
      const key = `${slideIndex}:${id}`;
      if (
        localProgress >= threshold &&
        localProgress < threshold + 0.09 &&
        !this.firedCues.has(key)
      ) {
        this.firedCues.add(key);
        fn();
      }
    };

    if (slideIndex === 0) {
      fireOnce("megaphone_alert", 0.04, () => this.playAlertChime());
      fireOnce("line1_pop", 0.18, () => this.playKineticPop(392));
      fireOnce("line3_pop", 0.35, () => this.playSparkleChord());
      fireOnce("bins_enter", 0.48, () => this.playKineticPop(523.25));
      fireOnce("eco_accent", 0.68, () => this.playMarimbaNote(659.25, 0.2));
    } else {
      fireOnce("slide_enter", 0.015, () =>
        this.playTransitionSound(slideIndex, transitionType)
      );
      fireOnce("slide_mid_accent", 0.44, () =>
        this.playMarimbaNote(slideIndex % 2 === 0 ? 587.33 : 659.25, 0.18)
      );
    }

    if (slideIndex === totalSlides - 1) {
      fireOnce("final_shimmer", 0.85, () => this.playFinalResolve());
    }
  }

  private startMusicLoop(playbackRate: number) {
    const pattern = [
      261.63, // C4
      329.63, // E4
      392.0, // G4
      523.25, // C5
      440.0, // A4
      392.0, // G4
      329.63, // E4
      293.66, // D4
    ];
    let step = 0;

    const playStep = () => {
      if (!this.ctx || !this.musicGain || this.mix.musicVolume <= 0.01) return;
      const freq = pattern[step % pattern.length];
      this.playWarmPluck(freq, this.musicGain, step % 4 === 0 ? 0.34 : 0.22);
      if (step % 4 === 0) {
        this.playWarmPluck(freq / 2, this.musicGain, 0.44);
      }
      step++;
    };

    playStep();
    const intervalMs = Math.max(
      190,
      Math.round(385 / Math.max(0.5, playbackRate))
    );
    this.musicTimer = window.setInterval(playStep, intervalMs);
  }

  private playWarmPluck(freq: number, dest: AudioNode, duration: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);

    const handle: ScheduledNode = { stop: () => osc.stop() };
    this.activeNodes.add(handle);
    osc.onended = () => this.activeNodes.delete(handle);
  }

  private playTransitionSound(slideIndex: number, transition: TransitionType) {
    if (!this.ctx || !this.sfxGain) return;
    const baseNotes = [523.25, 587.33, 659.25, 783.99];
    const root = baseNotes[slideIndex % baseNotes.length];

    if (transition === "leafSweep" || transition === "wipeReveal") {
      this.playSoftAirWhoosh(0.28);
      window.setTimeout(() => this.playMarimbaNote(root, 0.16), 70);
    } else if (transition === "particleDrift" || transition === "irisMorph") {
      this.playMarimbaNote(root, 0.16);
      window.setTimeout(() => this.playMarimbaNote(root * 1.25, 0.2), 65);
    } else if (transition === "cameraZoom" || transition === "depthParallax") {
      this.playKineticPop(root * 0.82);
    } else {
      this.playMarimbaNote(root, 0.18);
    }
  }

  private playSoftAirWhoosh(duration: number) {
    if (!this.ctx || !this.sfxGain) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / length) * Math.PI);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    const now = this.ctx.currentTime;
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + duration * 0.6);
    filter.frequency.exponentialRampToValueAtTime(680, now + duration);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + duration * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  private playAlertChime() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const start = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.28, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.27);
    });
  }

  private playKineticPop(baseFreq: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq * 0.74, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.16, now + 0.07);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private playMarimbaNote(freq: number, duration: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const hGain = this.ctx.createGain();
    hGain.gain.value = 0.16;

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.02);
    harmonic.stop(now + duration + 0.02);
  }

  private playSparkleChord() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      window.setTimeout(() => this.playMarimbaNote(freq, 0.22), idx * 45);
    });
  }

  private playFinalResolve() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      window.setTimeout(() => this.playMarimbaNote(freq, 0.45), idx * 60);
    });
  }

  public dispose() {
    this.stopPlayback();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
