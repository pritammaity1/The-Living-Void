import { AUDIO_CONFIG } from "./audioConfig";

interface AudioWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export interface LiveAudioLevels {
  bass: number;
  mid: number;
}

const sharedAudioLevels: LiveAudioLevels = { bass: 0, mid: 0 };

export function getLiveAudioLevels(): LiveAudioLevels {
  return sharedAudioLevels;
}

/**
 * Optional, muted-by-default Web Audio controller.
 * Initializes lazily after user interaction and never blocks rendering.
 */
export class AudioController {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserData: Uint8Array<ArrayBuffer> | null = null;
  private droneOsc: OscillatorNode | null = null;
  private fifthOsc: OscillatorNode | null = null;
  private shimmerOsc: OscillatorNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private chargeOsc: OscillatorNode | null = null;
  private chargeGain: GainNode | null = null;
  private lfoGain: GainNode | null = null;
  private fifthGain: GainNode | null = null;
  private shimmerGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private currentBaseFreq: number = AUDIO_CONFIG.ambientBaseFrequencyHz;
  private currentSceneFilterHz = 180;
  private enabled = false;
  private lastPulseAt = 0;
  private lastUiTickAt = 0;

  async setEnabled(nextEnabled: boolean): Promise<boolean> {
    this.enabled = nextEnabled;

    if (!nextEnabled) {
      this.fadeGain(0);
      return false;
    }

    const ready = await this.ensureContextReady();
    if (!ready) {
      this.enabled = false;
      return false;
    }

    this.fadeGain(AUDIO_CONFIG.masterGain);
    return true;
  }

  setSceneIndex(sceneIndex: number): void {
    if (!this.enabled || !this.context || !this.droneOsc || !this.droneFilter) {
      return;
    }

    const clampedIdx = Math.max(
      0,
      Math.min(AUDIO_CONFIG.sceneDetuneByIndex.length - 1, sceneIndex),
    );
    const semitoneShift = AUDIO_CONFIG.sceneDetuneByIndex[clampedIdx];
    const targetFreq =
      AUDIO_CONFIG.ambientBaseFrequencyHz * Math.pow(2, semitoneShift / 12);
    this.currentBaseFreq = targetFreq;
    this.currentSceneFilterHz = 175 + clampedIdx * 48;

    const now = this.context.currentTime;
    this.droneOsc.frequency.setTargetAtTime(targetFreq, now, 0.38);
    this.fifthOsc?.frequency.setTargetAtTime(targetFreq * 1.498, now, 0.42);
    this.shimmerOsc?.frequency.setTargetAtTime(targetFreq * 2.008, now, 0.45);
    this.droneFilter.frequency.setTargetAtTime(
      this.currentSceneFilterHz,
      now,
      0.38,
    );
  }

  setMotionEnergy(energy: number): void {
    if (!this.enabled || !this.context || !this.droneFilter || !this.shimmerGain) {
      return;
    }

    const clamped = Math.min(1, Math.max(0, energy));
    const now = this.context.currentTime;
    this.droneFilter.frequency.setTargetAtTime(
      this.currentSceneFilterHz + clamped * 220,
      now,
      0.22,
    );
    this.shimmerGain.gain.setTargetAtTime(0.11 + clamped * 0.14, now, 0.25);
  }

  triggerInteractionPulse(intensity = 0.5): void {
    if (!this.enabled || !this.context || !this.masterGain) {
      return;
    }

    const nowMs = performance.now();
    if (nowMs - this.lastPulseAt < AUDIO_CONFIG.pulseCooldownMs) {
      return;
    }
    this.lastPulseAt = nowMs;

    try {
      const now = this.context.currentTime;
      const clamped = Math.min(1, Math.max(0.1, intensity));

      // Sub resonant impact
      const subOsc = this.context.createOscillator();
      const subGain = this.context.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(190 + clamped * 140, now);
      subOsc.frequency.exponentialRampToValueAtTime(72, now + 0.26);

      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(0.08 * clamped, now + 0.018);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      subOsc.connect(subGain);
      subGain.connect(this.masterGain);
      subOsc.start(now);
      subOsc.stop(now + 0.3);

      // Soft crystalline overtone
      const chimeOsc = this.context.createOscillator();
      const chimeGain = this.context.createGain();
      chimeOsc.type = "triangle";
      chimeOsc.frequency.setValueAtTime(
        this.currentBaseFreq * (6 + clamped * 2),
        now,
      );
      chimeOsc.frequency.exponentialRampToValueAtTime(
        this.currentBaseFreq * 4,
        now + 0.24,
      );

      chimeGain.gain.setValueAtTime(0.0001, now);
      chimeGain.gain.linearRampToValueAtTime(0.028 * clamped, now + 0.015);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

      chimeOsc.connect(chimeGain);
      chimeGain.connect(this.masterGain);
      chimeOsc.start(now);
      chimeOsc.stop(now + 0.26);
    } catch {
      // Never propagate audio synthesis failures.
    }
  }

  triggerModeShift(pitchMultiplier = 1): void {
    if (!this.enabled || !this.context || !this.masterGain) {
      return;
    }

    try {
      const now = this.context.currentTime;
      const baseFreq = 240 * Math.max(0.6, Math.min(1.8, pitchMultiplier));

      const oscA = this.context.createOscillator();
      const oscB = this.context.createOscillator();
      const gain = this.context.createGain();

      oscA.type = "triangle";
      oscA.frequency.setValueAtTime(baseFreq, now);
      oscA.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.16);

      oscB.type = "sine";
      oscB.frequency.setValueAtTime(baseFreq * 1.5, now + 0.03);
      oscB.frequency.exponentialRampToValueAtTime(baseFreq * 2.0, now + 0.2);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.036, now + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(this.masterGain);

      oscA.start(now);
      oscB.start(now + 0.03);
      oscA.stop(now + 0.25);
      oscB.stop(now + 0.26);
    } catch {
      // Never propagate audio synthesis failures.
    }
  }

  setChargeLevel(level: number): void {
    if (!this.enabled || !this.context || !this.chargeGain || !this.chargeOsc) {
      return;
    }
    const clamped = Math.min(1, Math.max(0, level));
    const now = this.context.currentTime;
    this.chargeOsc.frequency.setTargetAtTime(
      this.currentBaseFreq * (2 + clamped * 3.2),
      now,
      0.06,
    );
    this.chargeGain.gain.setTargetAtTime(clamped * 0.09, now, 0.06);
  }

  triggerNovaRelease(strength = 1): void {
    if (!this.enabled || !this.context || !this.masterGain) {
      return;
    }
    try {
      const now = this.context.currentTime;
      const clamped = Math.min(1, Math.max(0.2, strength));
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340 + clamped * 220, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.55);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14 * clamped, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.6);
    } catch {
      // Never propagate audio synthesis failures.
    }
  }

  triggerUiTick(kind: "hover" | "select"): void {
    if (!this.enabled || !this.context || !this.masterGain) {
      return;
    }

    const nowMs = performance.now();
    if (kind === "hover" && nowMs - this.lastUiTickAt < 45) {
      return;
    }
    this.lastUiTickAt = nowMs;

    try {
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = kind === "hover" ? "triangle" : "sine";

      if (kind === "hover") {
        osc.frequency.setValueAtTime(1480, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.018);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.007, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      } else {
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.032);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.018, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      }

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.042);
    } catch {
      // Never propagate audio synthesis failures.
    }
  }

  sampleAudioLevels(): LiveAudioLevels {
    if (!this.enabled || !this.analyser || !this.analyserData) {
      sharedAudioLevels.bass *= 0.85;
      sharedAudioLevels.mid *= 0.85;
      return sharedAudioLevels;
    }

    this.analyser.getByteFrequencyData(this.analyserData);
    let bassSum = 0;
    let midSum = 0;
    for (let i = 0; i < 6; i += 1) {
      bassSum += this.analyserData[i] ?? 0;
    }
    for (let i = 6; i < 16; i += 1) {
      midSum += this.analyserData[i] ?? 0;
    }
    sharedAudioLevels.bass = Math.min(1, bassSum / (6 * 255));
    sharedAudioLevels.mid = Math.min(1, midSum / (10 * 255));
    return sharedAudioLevels;
  }

  dispose(): void {
    this.enabled = false;
    sharedAudioLevels.bass = 0;
    sharedAudioLevels.mid = 0;
    try {
      this.droneOsc?.stop();
      this.fifthOsc?.stop();
      this.shimmerOsc?.stop();
      this.lfoOsc?.stop();
      this.chargeOsc?.stop();
      this.droneOsc?.disconnect();
      this.fifthOsc?.disconnect();
      this.shimmerOsc?.disconnect();
      this.lfoOsc?.disconnect();
      this.chargeOsc?.disconnect();
      this.lfoGain?.disconnect();
      this.fifthGain?.disconnect();
      this.shimmerGain?.disconnect();
      this.chargeGain?.disconnect();
      this.droneFilter?.disconnect();
      this.analyser?.disconnect();
      this.masterGain?.disconnect();
      void this.context?.close();
    } catch {
      // Ignore cleanup errors when audio context was never active.
    } finally {
      this.droneOsc = null;
      this.fifthOsc = null;
      this.shimmerOsc = null;
      this.lfoOsc = null;
      this.chargeOsc = null;
      this.lfoGain = null;
      this.fifthGain = null;
      this.shimmerGain = null;
      this.chargeGain = null;
      this.droneFilter = null;
      this.analyser = null;
      this.analyserData = null;
      this.masterGain = null;
      this.context = null;
    }
  }

  private async ensureContextReady(): Promise<boolean> {
    if (typeof window === "undefined") {
      return false;
    }

    const AudioCtx =
      window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!AudioCtx) {
      return false;
    }

    try {
      if (!this.context) {
        this.context = new AudioCtx();
        this.masterGain = this.context.createGain();
        this.masterGain.gain.value = 0;

        this.droneFilter = this.context.createBiquadFilter();
        this.droneFilter.type = "lowpass";
        this.droneFilter.frequency.value = this.currentSceneFilterHz;
        this.droneFilter.Q.value = 1.4;

        // Sub fundamental
        this.droneOsc = this.context.createOscillator();
        this.droneOsc.type = "sine";
        this.droneOsc.frequency.value = this.currentBaseFreq;
        this.droneOsc.connect(this.droneFilter);

        // Detuned harmonic fifth (left-panned when StereoPannerNode exists)
        this.fifthOsc = this.context.createOscillator();
        this.fifthOsc.type = "triangle";
        this.fifthOsc.frequency.value = this.currentBaseFreq * 1.498;
        this.fifthGain = this.context.createGain();
        this.fifthGain.gain.value = 0.24;
        this.fifthOsc.connect(this.fifthGain);
        if (typeof this.context.createStereoPanner === "function") {
          const panL = this.context.createStereoPanner();
          panL.pan.value = -0.26;
          this.fifthGain.connect(panL);
          panL.connect(this.droneFilter);
        } else {
          this.fifthGain.connect(this.droneFilter);
        }

        // Upper octave shimmer (right-panned)
        this.shimmerOsc = this.context.createOscillator();
        this.shimmerOsc.type = "sine";
        this.shimmerOsc.frequency.value = this.currentBaseFreq * 2.008;
        this.shimmerGain = this.context.createGain();
        this.shimmerGain.gain.value = 0.12;
        this.shimmerOsc.connect(this.shimmerGain);
        if (typeof this.context.createStereoPanner === "function") {
          const panR = this.context.createStereoPanner();
          panR.pan.value = 0.28;
          this.shimmerGain.connect(panR);
          panR.connect(this.droneFilter);
        } else {
          this.shimmerGain.connect(this.droneFilter);
        }

        // Organic slow breathing LFO on filter cutoff
        this.lfoOsc = this.context.createOscillator();
        this.lfoOsc.type = "sine";
        this.lfoOsc.frequency.value = 0.14;
        this.lfoGain = this.context.createGain();
        this.lfoGain.gain.value = 42;
        this.lfoOsc.connect(this.lfoGain);
        this.lfoGain.connect(this.droneFilter.frequency);

        this.droneFilter.connect(this.masterGain);

        if (typeof this.context.createAnalyser === "function") {
          this.analyser = this.context.createAnalyser();
          this.analyser.fftSize = 64;
          this.analyser.smoothingTimeConstant = 0.82;
          this.analyserData = new Uint8Array(
            new ArrayBuffer(this.analyser.frequencyBinCount),
          );
          this.masterGain.connect(this.analyser);
          this.analyser.connect(this.context.destination);
        } else {
          this.masterGain.connect(this.context.destination);
        }

        // Harmonic hold-to-charge tension riser
        this.chargeOsc = this.context.createOscillator();
        this.chargeOsc.type = "triangle";
        this.chargeOsc.frequency.value = this.currentBaseFreq * 2;
        this.chargeGain = this.context.createGain();
        this.chargeGain.gain.value = 0;
        this.chargeOsc.connect(this.chargeGain);
        this.chargeGain.connect(this.masterGain);

        this.droneOsc.start();
        this.fifthOsc.start();
        this.shimmerOsc.start();
        this.lfoOsc.start();
        this.chargeOsc.start();
      }

      if (this.context.state === "suspended") {
        await this.context.resume();
      }

      return this.context.state === "running";
    } catch {
      return false;
    }
  }

  private fadeGain(targetGain: number): void {
    if (!this.context || !this.masterGain) {
      return;
    }

    const now = this.context.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(
      targetGain,
      now + AUDIO_CONFIG.fadeDurationSeconds,
    );
  }
}
