float fbm3(vec3 p) {
  float value = 0.0;
  float amplitude = 0.5;
  vec3 shift = p;

  for (int i = 0; i < 3; i++) {
    value += amplitude * snoise3(shift);
    shift = shift * 2.04 + vec3(13.7, 7.1, 19.3);
    amplitude *= 0.5;
  }

  return value;
}
