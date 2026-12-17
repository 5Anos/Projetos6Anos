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
 * Web Audio engine synchronizing multi-slide Gemini PT-PT voiceovers (WAV),
 * procedural animation SFX cues, and a soft eco-marimba instrumental bed.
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
    sfxVolume: 0.65,
    musicVolume: 0.3,
  };
  private firedCues: Set<string> = new Set();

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

  private applyMix() {
    if (!this.ctx || !this.voiceGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const hasVoice = this.voiceClips.length > 0 && this.mix.voiceVolume > 0.05;
    // Gently duck background music when voiceover is active
    const duckFactor = hasVoice ? 0.38 : 0.72;

    this.voiceGain.gain.setTargetAtTime(this.mix.voiceVolume, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.mix.sfxVolume * 0.5, now, 0.04);
    this.musicGain.gain.setTargetAtTime(
      this.mix.musicVolume * duckFactor * 0.36,
      now,
      0.06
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

  public startPlayback(offsetSec: number, playbackRate = 1) {
    const ctx = this.ensureContext();
    this.stopPlayback();
    this.firedCues.clear();

    const baseCtxTime = ctx.currentTime;

    // Schedule all slide voiceovers whose audio overlaps or follows offsetSec
    if (this.voiceClips.length > 0 && this.voiceGain) {
      for (const clip of this.voiceClips) {
        const clipEnd = clip.startTime + clip.buffer.duration;
        if (clipEnd <= offsetSec + 0.04) continue;

        const src = ctx.createBufferSource();
        src.buffer = clip.buffer;
        src.playbackRate.value = playbackRate;
        src.connect(this.voiceGain);

        if (offsetSec >= clip.startTime) {
          const bufferOffset = Math.max(
            0,
            Math.min(offsetSec - clip.startTime, clip.buffer.duration - 0.03)
          );
          src.start(baseCtxTime, bufferOffset);
        } else {
          const delaySec = (clip.startTime - offsetSec) / Math.max(0.25, playbackRate);
          src.start(baseCtxTime + delaySec, 0);
        }

        this.activeVoiceSources.add(src);
        src.onended = () => {
          this.activeVoiceSources.delete(src);
        };
      }
    }

    // Start cheerful eco-marimba instrumental pulse
    this.startMusicLoop(playbackRate);
  }

  public stopPlayback() {
    this.stopVoiceOnly();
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
   * Triggers synchronized procedural SFX across all slides in the sequence.
   */
  public triggerSlideCues(
    slideIndex: number,
    localProgress: number,
    totalSlides: number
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
      fireOnce("megaphone_alert", 0.05, () => this.playAlertChime());
      fireOnce("line1_pop", 0.19, () => this.playKineticPop(392));
      fireOnce("line2_pop", 0.28, () => this.playKineticPop(440));
      fireOnce("line3_pop", 0.36, () => this.playSparkleChord());
      fireOnce("bins_enter", 0.5, () => this.playKineticPop(523.25));
      fireOnce("eco_verde", 0.61, () => this.playMarimbaNote(523.25, 0.22));
      fireOnce("eco_azul", 0.69, () => this.playMarimbaNote(659.25, 0.22));
      fireOnce("eco_amarelo", 0.77, () => this.playMarimbaNote(783.99, 0.26));
    } else {
      fireOnce("slide_enter", 0.02, () => this.playTransitionChime(slideIndex));
      fireOnce("slide_mid_pop", 0.26, () =>
        this.playKineticPop(slideIndex % 2 === 0 ? 440 : 493.88)
      );
      fireOnce("slide_sparkle", 0.52, () =>
        this.playMarimbaNote(slideIndex % 2 === 0 ? 659.25 : 783.99, 0.22)
      );
    }

    if (slideIndex === totalSlides - 1) {
      fireOnce("final_shimmer", 0.84, () => this.playFinalResolve());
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
        this.playWarmPluck(freq / 2, this.musicGain, 0.45);
      }
      step++;
    };

    playStep();
    const intervalMs = Math.max(180, Math.round(375 / Math.max(0.5, playbackRate)));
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
    gain.gain.linearRampToValueAtTime(0.32, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);

    const handle: ScheduledNode = { stop: () => osc.stop() };
    this.activeNodes.add(handle);
    osc.onended = () => this.activeNodes.delete(handle);
  }

  private playTransitionChime(slideIndex: number) {
    if (!this.ctx || !this.sfxGain) return;
    const baseNotes = [523.25, 587.33, 659.25, 783.99];
    const f1 = baseNotes[slideIndex % baseNotes.length];
    const f2 = f1 * 1.25;
    this.playMarimbaNote(f1, 0.18);
    window.setTimeout(() => this.playMarimbaNote(f2, 0.22), 75);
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
      gain.gain.linearRampToValueAtTime(0.36, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  private playKineticPop(baseFreq: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.075);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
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
    gain.gain.linearRampToValueAtTime(0.28, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const hGain = this.ctx.createGain();
    hGain.gain.value = 0.18;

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
      window.setTimeout(() => this.playMarimbaNote(freq, 0.24), idx * 45);
    });
  }

  private playFinalResolve() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      window.setTimeout(() => this.playMarimbaNote(freq, 0.5), idx * 60);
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
