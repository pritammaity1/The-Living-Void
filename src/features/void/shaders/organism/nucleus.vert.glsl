uniform float uTime;
uniform float uBreath;
uniform float uEnergy;
uniform float uDisturbance;
uniform float uChargeLevel;
uniform float uAudioBass;
uniform float uSpikeIntensity;
uniform float uAwakeningSurge;
uniform vec4 uModeWeights;
uniform vec3 uPointerWorld;
uniform float uPointerActive;
uniform vec3 uShockwaveOrigin;
uniform float uShockwaveProgress;
uniform float uShockwaveStrength;

varying vec3 vNormalWorld;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying float vInteractionHeat;
varying float vFractureFacet;
varying float vFerroCrest;

// @void_noise
// @void_fbm
// @void_lighting

void main() {
  vec3 pos = position;
  vec3 norm = normalize(normal);

  float slowWave = snoise3(pos * 1.45 + vec3(0.0, uTime * 0.2, uTime * 0.14));
  float fineWave = fbm3(pos * 2.8 - vec3(uTime * 0.28, 0.0, uTime * 0.18));

  // Mode-specific architectural geometry deformation
  float energyPulse = sin(pos.y * 8.0 - uTime * 3.4) * 0.03 * uModeWeights.y;
  float fractureNoise = snoise3(floor(pos * 4.5) * 0.45 + vec3(0.17));
  float fractureStep = sign(fractureNoise) * pow(max(abs(fractureNoise), 0.0001), 0.75) * 0.14 * uModeWeights.z;

  float spiralAngle = (pos.y * 1.35 + uTime * 0.45) * uModeWeights.w;
  float s = sin(spiralAngle);
  float c = cos(spiralAngle);
  pos.xz = mat2(c, -s, s, c) * pos.xz;
  norm.xz = mat2(c, -s, s, c) * norm.xz;

  float breathOffset = sin(uTime * 1.15 + pos.y * 1.4) * 0.02 * uBreath;
  float disturbanceOffset = fineWave * 0.08 * uDisturbance;

  vec4 initialWorld = modelMatrix * vec4(pos, 1.0);
  float pointerProx = computeInteractionFalloff(initialWorld.xyz, uPointerWorld, 1.35) * uPointerActive;

  // Magnetic ferrofluid spikes erupting along pointer direction, charge buildup, and audio bass
  vec3 toPointer = normalize(uPointerWorld - initialWorld.xyz + vec3(0.0001));
  float pointerAlign = max(dot(norm, toPointer), 0.0);
  float spikeField = snoise3(norm * 5.2 + vec3(uTime * 0.22, -uTime * 0.18, uTime * 0.16));
  float ferroSpike = pow(clamp(0.5 + 0.5 * spikeField, 0.0001, 1.0), 5.2);
  float ferroAmp = (0.025 + 0.11 * uEnergy + 0.24 * uChargeLevel + 0.15 * pointerProx * (0.35 + 0.65 * pointerAlign) + 0.11 * uAudioBass) * uSpikeIntensity;
  float ferroDisplacement = ferroSpike * ferroAmp;

  // Compress core cleanly during hold-charge and expand radially on Awakening surge
  float chargeCompress = -0.14 * uChargeLevel + 0.18 * uAwakeningSurge;

  float shockDist = distance(initialWorld.xyz, uShockwaveOrigin);
  float shockRing = exp(-pow((shockDist - uShockwaveProgress * 2.5) * 4.2, 2.0));
  float shockPulse = shockRing * (1.0 - uShockwaveProgress) * uShockwaveStrength;

  float displacement = breathOffset + slowWave * 0.024 + disturbanceOffset + energyPulse + fractureStep + ferroDisplacement + chargeCompress + pointerProx * 0.045 + shockPulse * 0.085;
  pos += norm * displacement;

  vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;
  vLocalPos = pos;
  vNormalWorld = normalize(mat3(modelMatrix) * norm);
  vInteractionHeat = clamp(pointerProx + shockPulse * 1.35 + uChargeLevel * 0.65, 0.0, 1.0);
  vFractureFacet = clamp(abs(fractureNoise) * uModeWeights.z, 0.0, 1.0);
  vFerroCrest = clamp(ferroSpike * clamp(ferroAmp * 4.2, 0.0, 1.0), 0.0, 1.0);

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
