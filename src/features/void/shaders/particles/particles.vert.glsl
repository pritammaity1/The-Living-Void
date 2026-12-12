attribute vec3 aHomePosition;
attribute float aSeed;
attribute float aCategory;
attribute vec2 aSimUv;

uniform float uTime;
uniform float uPixelRatio;
uniform float uBaseSize;
uniform float uUseGpuTexture;
uniform sampler2D uPositionTexture;
uniform float uEnergyGain;
uniform float uSwirlStrength;
uniform vec3 uPointerWorld;
uniform float uPointerActive;

varying float vCategory;
varying float vSeed;
varying float vEnergy;

// @void_noise

void main() {
  vec3 worldBase = position;
  if (uUseGpuTexture > 0.5) {
    worldBase = texture2D(uPositionTexture, aSimUv).xyz;
  } else {
    float angle = uTime * (0.12 + aSeed * 0.16) * uSwirlStrength;
    float s = sin(angle);
    float c = cos(angle);
    worldBase.xz = mat2(c, -s, s, c) * worldBase.xz;
    worldBase.y += sin(uTime * 0.75 + aSeed * 6.2831) * 0.03;
  }

  vec4 worldPosition = modelMatrix * vec4(worldBase, 1.0);
  float distToPointer = distance(worldPosition.xyz, uPointerWorld);
  float pointerBoost = (1.0 - smoothstep(0.0, 1.4, distToPointer)) * uPointerActive;

  vec4 mvPosition = viewMatrix * worldPosition;
  float energyScale = 1.0 + clamp(uEnergyGain - 0.5, 0.0, 0.9) * 0.36;
  float sizeScale = uBaseSize * energyScale * (0.58 + 0.62 * pow(max(aSeed, 0.0001), 2.2) + pointerBoost * 0.38);
  gl_PointSize = clamp(sizeScale * uPixelRatio * (34.0 / max(1.8, -mvPosition.z)), 1.0, 3.8 * uPixelRatio);

  vCategory = aCategory;
  vSeed = aSeed;
  vEnergy = clamp(uEnergyGain * 0.65 + pointerBoost * 0.85, 0.0, 1.35);

  gl_Position = projectionMatrix * mvPosition;
}
