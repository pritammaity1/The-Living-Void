uniform float uOpacity;
uniform vec3 uCoreColor;
uniform vec3 uMembraneColor;
uniform vec3 uOrbitColor;
uniform vec3 uInteractionColor;

varying float vCategory;
varying float vSeed;
varying float vEnergy;

void main() {
  vec2 centered = gl_PointCoord - vec2(0.5);
  float dist = length(centered);
  if (dist > 0.5) {
    discard;
  }

  // Ultra-crisp optical pinpoint micro-spark + tight atmospheric halo
  float pinpoint = exp(-dist * dist * 82.0);
  float softHalo = exp(-dist * dist * 22.0) * 0.14;
  float shape = pinpoint + softHalo;

  vec3 baseColor = uOrbitColor;
  if (vCategory < 0.5) {
    baseColor = uCoreColor;
  } else if (vCategory < 1.5) {
    baseColor = uMembraneColor;
  } else if (vCategory > 2.5) {
    baseColor = mix(uMembraneColor, uInteractionColor, 0.55);
  }

  // Keep cyan selective to high-energy sparkles or intensified ENERGY mode
  float sparkleCyan = smoothstep(0.8, 0.99, vSeed) * 0.58 + clamp(vEnergy - 0.25, 0.0, 1.0) * 0.72;
  vec3 finalColor = mix(baseColor, uInteractionColor, clamp(sparkleCyan, 0.0, 0.95));
  finalColor += vec3(0.68, 0.82, 1.0) * pinpoint * (0.85 + max(0.0, vEnergy - 0.5) * 0.9);

  float alpha = shape * uOpacity * (0.35 + 0.65 * vSeed) * (0.85 + clamp(vEnergy, 0.0, 1.2) * 0.35);
  gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 0.96));
}
