uniform float uTime;
uniform float uEnergy;
uniform float uBaseOpacity;
uniform float uFresnelPower;
uniform float uQualityLevel;
uniform float uTransitionWave;
uniform float uLayerFocus;
uniform float uChargeLevel;
uniform float uScanY;
uniform float uScanStrength;
uniform sampler2D uEnvMap;
uniform float uHasEnvMap;
uniform vec4 uModeWeights;
uniform vec3 uBaseColor;
uniform vec3 uRimColor;
uniform vec3 uCyanHighlight;
uniform vec3 uIceRim;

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
  vec3 N = normalize(vNormalWorld);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float fresnel = computeFresnel(N, V, uFresnelPower);
  float sharpEdge = pow(max(fresnel, 0.0001), 4.8);
  float foldTint = smoothstep(0.36, 0.9, vFoldFactor);

  // Delicate folded glass contour filaments
  float creaseNoise = snoise3(vLocalPos * 4.8 + vec3(0.0, uTime * 0.11, 0.0));
  float creaseLine = pow(clamp(1.0 - abs(creaseNoise), 0.0001, 1.0), 10.5);

  float highDetail = smoothstep(0.55, 1.0, uQualityLevel);
  float fineNoise = highDetail > 0.01 ? snoise3(vLocalPos * 9.2 - vec3(uTime * 0.14)) : 0.0;
  float fineContour = highDetail * pow(clamp(1.0 - abs(fineNoise), 0.0001, 1.0), 12.0) * 0.55;

  float waveShift = 0.5 + 0.5 * sin(vLocalPos.y * 4.5 - uTime * 1.5 + vFoldFactor * 2.6);
  float chromaticRim = highDetail * pow(max(fresnel, 0.0001), 3.0) * (0.26 + 0.55 * uTransitionWave);

  vec3 color = mix(uBaseColor, uRimColor, fresnel * 0.72 + foldTint * 0.16);
  vec3 studioEnv = sampleStudioEnv(uEnvMap, uHasEnvMap, N, V, uRimColor, uCyanHighlight);
  vec3 dispShift = sampleStudioEnv(uEnvMap, uHasEnvMap, normalize(N + vec3(0.04, -0.02, 0.0)), V, uIceRim, uCyanHighlight);
  vec3 prismRefl = vec3(dispShift.r, studioEnv.g, studioEnv.b);
  color += prismRefl * (0.55 + 0.35 * uQualityLevel) * (0.35 + 0.65 * fresnel);
  color += uRimColor * (creaseLine * 0.72 + fineContour * 0.55);
  color = mix(color, uCyanHighlight, (sharpEdge * 0.65 + creaseLine * 0.34 + waveShift * 0.16 * uEnergy + chromaticRim) * (0.35 + 0.65 * fresnel));
  color = mix(color, uIceRim, pow(max(fresnel, 0.0001), 5.8) * (0.52 + 0.32 * uEnergy + uTransitionWave * 0.25));
  color += uCyanHighlight * vFractureIntensity * sharpEdge * 0.85;
  color += mix(uRimColor, uCyanHighlight, 0.55) * uModeWeights.w * creaseLine * 0.45;
  color = mix(color, uCyanHighlight, vLocalImpulse * 0.72 * (0.28 + 0.72 * fresnel));

  float scanLine = exp(-pow((vLocalPos.y - uScanY) * 20.0, 2.0)) * uScanStrength;
  color += uIceRim * scanLine * 0.95;
  color += uCyanHighlight * uChargeLevel * sharpEdge * 0.75;

  // Keep separated ribbon veil ultra-clear at normal incidence so core + bridging veins show cleanly
  float alpha = clamp(
    (uBaseOpacity * (0.09 + 0.46 * foldTint) + fresnel * (0.52 + 0.26 * uEnergy) + creaseLine * 0.3 + fineContour * 0.2 + vLocalImpulse * 0.24 + scanLine * 0.38 + uChargeLevel * 0.14 * fresnel + uTransitionWave * 0.12 * fresnel) * uLayerFocus,
    0.015,
    0.9
  );

  gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(6.0)), alpha);
}
