float computeFresnel(vec3 normalDir, vec3 viewDir, float power) {
  float ndotv = clamp(dot(normalize(normalDir), normalize(viewDir)), 0.0, 1.0);
  return pow(max(1.0 - ndotv, 0.0001), power);
}

float computeInteractionFalloff(vec3 worldPos, vec3 targetPos, float radius) {
  float dist = distance(worldPos, targetPos);
  return 1.0 - smoothstep(0.0, max(radius, 0.001), dist);
}

/**
 * Procedural dark-studio softbox environment reflection along R = reflect(-V, N).
 * Gives obsidian-glass curvature crisp violet/cyan rim light ribbons without cubemaps.
 */
vec3 computeStudioReflection(vec3 normalDir, vec3 viewDir, vec3 violetAccent, vec3 cyanAccent) {
  vec3 N = normalize(normalDir);
  vec3 V = normalize(viewDir);
  vec3 R = reflect(-V, N);

  float overheadStrip = smoothstep(0.45, 0.92, R.y) * smoothstep(-0.55, 0.45, R.x);
  float sideCyanStrip = smoothstep(0.32, 0.88, -R.x) * (1.0 - abs(R.y) * 0.6);
  float lowerFill = smoothstep(-0.85, -0.25, R.y) * 0.28;

  return violetAccent * (overheadStrip * 0.45 + lowerFill) +
    cyanAccent * (sideCyanStrip * 0.32);
}

vec2 dirToEquirectUv(vec3 dir) {
  float xSafe = abs(dir.x) > 0.0001 ? dir.x : 0.0001;
  float u = atan(dir.z, xSafe) / 6.2831853 + 0.5;
  float v = asin(clamp(dir.y, -0.9995, 0.9995)) / 3.14159265 + 0.5;
  return vec2(u, v);
}

vec3 sampleStudioEnv(sampler2D envMap, float hasEnv, vec3 normalDir, vec3 viewDir, vec3 violetAccent, vec3 cyanAccent) {
  if (hasEnv < 0.5) {
    return computeStudioReflection(normalDir, viewDir, violetAccent, cyanAccent);
  }
  vec3 R = reflect(-normalize(viewDir), normalize(normalDir));
  vec3 raw = texture2D(envMap, dirToEquirectUv(R)).rgb;
  return pow(max(raw, vec3(0.0001)), vec3(1.55)) * 2.15;
}
