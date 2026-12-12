uniform float uTime;
uniform float uActivity;
uniform float uDisturbance;
uniform float uQualityLevel;
uniform float uTransitionWave;
uniform float uLayerFocus;
uniform float uBaseOpacity;
uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
uniform vec3 uHighlightColor;

varying vec2 vUv;
varying float vPhase;
varying float vTier;
varying vec3 vWorldPos;

void main() {
  float speed = 0.26 + 0.38 * uActivity + uTransitionWave * 0.25;
  float travel = fract(vUv.x - uTime * speed + vPhase * 3.17);
  float pulse = smoothstep(0.0, 0.12, travel) * (1.0 - smoothstep(0.12, 0.42, travel));
  float hotKnot = pow(max(pulse, 0.0001), 2.6);

  // Taper outward secondary tendrils smoothly near their tip
  float tipFade = vTier < 0.5 ? (1.0 - smoothstep(0.65, 1.0, vUv.x)) : 1.0;

  vec3 baseTone = mix(uPrimaryColor, uHighlightColor, hotKnot * (0.82 + 0.18 * uQualityLevel));
  float cyanWeight = clamp((1.0 - vTier) * 0.48 + hotKnot * (0.3 + uDisturbance * 0.58 + uTransitionWave * 0.35), 0.0, 0.94);
  vec3 color = mix(baseTone, uSecondaryColor, cyanWeight);

  float intensity = (0.55 + 0.62 * uActivity + hotKnot * (1.1 + 0.42 * uQualityLevel) + uTransitionWave * 0.4) * uLayerFocus;
  float alpha = clamp(
    uBaseOpacity * (0.42 + 0.58 * pulse) * (0.72 + 0.28 * uActivity) * tipFade * clamp(uLayerFocus, 0.18, 1.35),
    0.0,
    0.96
  );

  gl_FragColor = vec4(clamp(color * intensity, vec3(0.0), vec3(6.0)), alpha);
}
