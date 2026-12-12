uniform float uTime;
uniform float uBreath;
uniform float uTension;
uniform float uDisturbance;
uniform vec4 uModeWeights;
uniform vec3 uPointerWorld;
uniform float uPointerActive;
uniform vec3 uShockwaveOrigin;
uniform float uShockwaveProgress;
uniform float uShockwaveStrength;

varying vec3 vNormalWorld;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying float vFoldFactor;
varying float vLocalImpulse;
varying float vFractureIntensity;

// @void_noise
// @void_fbm
// @void_lighting

void main() {
  vec3 pos = position;
  vec3 norm = normalize(normal);

  // Flowing ribbon-veil organic folds around the outer boundary
  float broad = snoise3(pos * 0.92 + vec3(0.0, uTime * 0.16, 0.0)) * 0.068;
  float medium = fbm3(pos * 2.05 + vec3(uTime * 0.2, -uTime * 0.14, 0.0)) * (0.056 + 0.036 * uTension);
  float fine = snoise3(pos * 5.4 - vec3(0.0, 0.0, uTime * 0.3)) * (0.01 + 0.028 * uDisturbance);

  // Crystalline fracture expansion + spiral torsional flow
  float shardNoise = snoise3(floor(pos * 3.8) * 0.55 + vec3(0.24));
  float fractureExpand = sign(shardNoise) * abs(shardNoise) * 0.16 * uModeWeights.z;

  float spiralAngle = (pos.y * 1.35 + uTime * 0.48) * uModeWeights.w;
  float s = sin(spiralAngle);
  float c = cos(spiralAngle);
  pos.xz = mat2(c, -s, s, c) * pos.xz;
  norm.xz = mat2(c, -s, s, c) * norm.xz;

  float breath = sin(uTime * 1.15 + pos.y * 1.2 - 0.35) * 0.022 * uBreath;

  vec4 initialWorld = modelMatrix * vec4(pos, 1.0);
  float pointerProx = computeInteractionFalloff(initialWorld.xyz, uPointerWorld, 1.4) * uPointerActive;

  float shockDist = distance(initialWorld.xyz, uShockwaveOrigin);
  float shockWave = exp(-pow((shockDist - uShockwaveProgress * 2.8) * 3.8, 2.0));
  float shockDelta = shockWave * (1.0 - uShockwaveProgress) * uShockwaveStrength;

  pos += norm * (broad + medium + fine + breath + fractureExpand + pointerProx * 0.08 + shockDelta * 0.13);

  vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;
  vLocalPos = pos;
  vNormalWorld = normalize(mat3(modelMatrix) * norm);
  vFoldFactor = clamp(medium * 8.0 + 0.5, 0.0, 1.0);
  vLocalImpulse = clamp(pointerProx + shockDelta * 1.4, 0.0, 1.0);
  vFractureIntensity = clamp(abs(shardNoise) * uModeWeights.z, 0.0, 1.0);

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
