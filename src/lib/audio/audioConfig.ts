export const AUDIO_CONFIG = {
  enabledByDefault: false,
  masterGain: 0.18,
  fadeDurationSeconds: 0.6,
  ambientBaseFrequencyHz: 54,
  sceneDetuneByIndex: [0, 4, 9, -6, 12, -2] as const,
  pulseCooldownMs: 140,
} as const;
