uniform float uTime;
uniform float uEnergy;
uniform float uDisturbance;
uniform float uQualityLevel;
uniform float uTransitionWave;
uniform float uLayerFocus;
uniform float uChargeLevel;
uniform float uAudioBass;
uniform float uScanY;
uniform float uScanStrength;
uniform sampler2D uEnvMap;
uniform float uHasEnvMap;
uniform vec4 uModeWeights;
uniform vec3 uBaseColor;
uniform vec3 uEmissiveColor;
uniform vec3 uHighlightColor;
uniform vec3 uCyanAccent;
uniform vec3 uRecessCenter;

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
  vec3 N = normalize(vNormalWorld);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float fresnel = computeFresnel(N, V, 3.1);
  float specularRim = pow(max(fresnel, 0.0001), 5.4);

  // Subtle internal specular obsidian shading
  vec3 keyDir = normalize(vec3(0.55, 0.78, 0.6));
  vec3 halfVec = normalize(keyDir + V);
  float keyDiff = max(dot(N, keyDir), 0.0);
  float spec = pow(max(dot(N, halfVec), 0.0001), 42.0) * (0.25 + 0.35 * uQualityLevel);

  // Fine bioluminescent subsurface micro-veins (razor-sharp power exponents preserve obsidian depth)
  float nA = snoise3(vLocalPos * 2.9 + vec3(uTime * 0.09, -uTime * 0.06, 0.0));
  float nB = snoise3(vLocalPos * 5.8 - vec3(0.0, uTime * 0.12, uTime * 0.08));
  float ridgeA = pow(clamp(1.0 - abs(nA), 0.0001, 1.0), 18.0);
  float ridgeB = pow(clamp(1.0 - abs(nB), 0.0001, 1.0), 20.0);
  float microWeight = smoothstep(0.55, 1.0, uQualityLevel);
  float nC = microWeight > 0.01 ? snoise3(vLocalPos * 10.4 + vec3(uTime * 0.14)) : 0.0;
  float ridgeC = microWeight * pow(clamp(1.0 - abs(nC), 0.0001, 1.0), 22.0) * 0.6;
  float veinNetwork = clamp(ridgeA * 0.88 + ridgeB * 0.68 + ridgeC, 0.0, 1.0);

  // Luminous neural synapse nodes
  float junctionNode = pow(clamp(ridgeA * ridgeB * 5.2, 0.0001, 1.0), 2.0);

  // Mode signatures:
  // Energy: traveling harmonic rings; Fracture: sharp crystalline seam fissures; Spiral: helical glow ribbons
  float energyBands = pow(clamp(0.5 + 0.5 * sin(vLocalPos.y * 12.0 - uTime * 3.8), 0.0001, 1.0), 7.0) * uModeWeights.y;
  float fractureCrack = smoothstep(0.32, 0.65, vFractureFacet) * ridgeA * 2.1 * uModeWeights.z;
  float spiralAngleSafe = abs(vLocalPos.x) + abs(vLocalPos.z) > 0.0001 ? atan(vLocalPos.z, vLocalPos.x) : 0.0;
  float spiralRibbon = pow(clamp(0.5 + 0.5 * sin(spiralAngleSafe * 3.0 + vLocalPos.y * 6.0 - uTime * 2.6), 0.0001, 1.0), 6.0) * uModeWeights.w;

  // Transition wavefront during scroll transitions
  float waveBand = exp(-pow((vLocalPos.y - sin(uTime * 1.4) * 0.55) * 3.6, 2.0));
  float transitionGlow = uTransitionWave * waveBand * (0.42 + 0.52 * veinNetwork);

  // Deep obsidian cavity recess
  float recessDist = distance(vLocalPos, uRecessCenter);
  float recessMask = 1.0 - smoothstep(0.05, 0.54, recessDist);

  // Start with deep obsidian ink + high-contrast liquid studio IBL reflection
  vec3 color = uBaseColor * (0.12 + 0.28 * keyDiff);
  color += vec3(0.68, 0.72, 1.0) * spec * 0.85;
  vec3 studioRefl = sampleStudioEnv(uEnvMap, uHasEnvMap, N, V, uHighlightColor, uCyanAccent);
  float liquidMask = mix(0.24, 1.05, fresnel);
  color += studioRefl * liquidMask * (0.55 + 0.35 * uQualityLevel);

  // Crisp internal veins + mode accents (restrained gain prevents whitewash)
  vec3 veinHue = mix(uEmissiveColor, uHighlightColor, 0.38 + 0.3 * uEnergy);
  color += veinHue * veinNetwork * (0.42 + 0.68 * uEnergy) * uLayerFocus;
  color += vec3(0.84, 0.92, 1.0) * junctionNode * (0.62 + 0.58 * uEnergy) * uLayerFocus;
  color += uCyanAccent * (energyBands * 0.78 + fractureCrack * 0.75 + spiralRibbon * 0.48);
  color += mix(uHighlightColor, uCyanAccent, 0.55) * transitionGlow * 0.7;

  // Crisp optical Fresnel contour + ferrofluid peak rim glow + MRI scan cross-section slice
  color = mix(color, uHighlightColor * 0.78, fresnel * (0.26 + 0.16 * uModeWeights.y + 0.25 * uChargeLevel));
  color = mix(color, uCyanAccent, specularRim * (0.42 + 0.38 * uEnergy + 0.36 * uModeWeights.y + 0.48 * uChargeLevel));
  color += vec3(0.82, 0.9, 1.0) * pow(max(fresnel, 0.0001), 8.2) * (0.32 + 0.3 * uAudioBass);
  color += mix(uHighlightColor, uCyanAccent, 0.72) * vFerroCrest * (0.75 + 0.9 * uChargeLevel);

  float scanSlice = exp(-pow((vLocalPos.y - uScanY) * 18.0, 2.0)) * uScanStrength;
  color += vec3(0.45, 0.92, 1.0) * scanSlice * (0.8 + 0.6 * veinNetwork);

  // Preserve deep obsidian core cavity
  color *= mix(1.0, 0.14, recessMask * 0.94);
  color += uEmissiveColor * (recessMask * 0.08 * (0.65 + 0.35 * sin(uTime * 1.3)));

  // Localized interaction & shockwave cyan surge
  float cyanMix = clamp(vInteractionHeat * 0.76 + uDisturbance * veinNetwork * 0.38 + transitionGlow * 0.4 + scanSlice * 0.65, 0.0, 0.92);
  color = mix(color, uCyanAccent, cyanMix * (0.28 + 0.72 * fresnel));

  gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.5)), 1.0);
}
