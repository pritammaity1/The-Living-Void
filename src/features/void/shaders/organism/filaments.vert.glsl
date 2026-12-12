attribute float aFilamentPhase;
attribute float aFilamentTier;

uniform float uTime;
uniform float uActivity;
uniform float uDisturbance;

varying vec2 vUv;
varying float vPhase;
varying float vTier;
varying vec3 vWorldPos;

// @void_noise

void main() {
  vUv = uv;
  vPhase = aFilamentPhase;
  vTier = aFilamentTier;

  vec3 pos = position;
  float sway = snoise3(pos * 1.8 + vec3(uTime * 0.45, aFilamentPhase * 6.28, 0.0));
  pos += normal * sway * (0.012 + 0.032 * uDisturbance);

  vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
