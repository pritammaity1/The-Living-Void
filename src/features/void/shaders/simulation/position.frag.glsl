uniform sampler2D uPositionTexture;
uniform sampler2D uVelocityTexture;
uniform float uDelta;
uniform float uMaxBounds;

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 posData = texture2D(uPositionTexture, uv);
  vec3 vel = texture2D(uVelocityTexture, uv).xyz;

  vec3 nextPos = posData.xyz + vel * uDelta;
  float dist = length(nextPos);
  if (dist > uMaxBounds) {
    nextPos = normalize(nextPos) * uMaxBounds;
  }

  gl_FragColor = vec4(nextPos, posData.w);
}
