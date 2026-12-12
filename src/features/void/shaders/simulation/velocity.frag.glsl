uniform sampler2D uPositionTexture;
uniform sampler2D uVelocityTexture;
uniform sampler2D uHomeTexture;
uniform float uTime;
uniform float uDelta;
uniform float uDamping;
uniform float uMaxSpeed;
uniform float uReturnStrength;
uniform float uSwirlStrength;
uniform float uTurbulence;
uniform float uRadialExpansion;
uniform vec3 uPointerWorld;
uniform vec3 uPointerVelocity;
uniform float uPointerActive;
uniform vec4 uForceWeights; // x: attraction, y: repulsion, z: vortex, w: wake
uniform float uDistortionWeight;
uniform vec3 uShockwaveOrigin;
uniform float uShockwaveProgress;
uniform float uShockwaveStrength;

// @void_noise

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec3 pos = texture2D(uPositionTexture, uv).xyz;
  vec3 vel = texture2D(uVelocityTexture, uv).xyz;
  vec3 home = texture2D(uHomeTexture, uv).xyz * uRadialExpansion;

  // Return-to-home cohesion
  vec3 toHome = home - pos;
  vec3 force = toHome * uReturnStrength;

  // Ambient helical swirl around Y axis + vertical golden-ratio stream oscillation
  vec3 tangent = vec3(-pos.z, 0.0, pos.x);
  float radialLen = length(tangent);
  if (radialLen > 0.001) {
    force += (tangent / radialLen) * uSwirlStrength * 0.58;
    float angleXZ = abs(pos.x) + abs(pos.z) > 0.0001 ? atan(pos.z, pos.x) : 0.0;
    float spiralLift = sin(angleXZ * 2.0 + radialLen * 3.0 - uTime * 1.4) * 0.18;
    force.y += spiralLift * clamp(uSwirlStrength * 0.4, 0.0, 1.2);
  }

  // Smooth multi-axis curl-like turbulence
  float nA = snoise3(pos * 1.35 + vec3(uTime * 0.24, 0.0, -uTime * 0.18));
  float nB = snoise3(pos * 1.35 + vec3(3.1, uTime * 0.21, 7.4));
  float nC = snoise3(pos * 1.35 + vec3(-5.2, 2.7, uTime * 0.26));
  force += vec3(nA, nB, nC) * uTurbulence * 0.48;

  // Pointer five-force field
  if (uPointerActive > 0.5) {
    vec3 deltaPtr = uPointerWorld - pos;
    float ptrDist = max(length(deltaPtr), 0.05);
    float falloff = 1.0 - smoothstep(0.0, 2.6, ptrDist);
    vec3 dir = deltaPtr / ptrDist;

    force += dir * (uForceWeights.x * falloff * 2.1);
    force -= dir * (uForceWeights.y * falloff * 2.5);

    vec3 vortexAxis = cross(vec3(0.0, 1.0, 0.0), dir);
    force += vortexAxis * (uForceWeights.z * falloff * 2.4);
    force += uPointerVelocity * (uForceWeights.w * falloff * 1.35);
    force += vec3(nA) * (uDistortionWeight * falloff * 1.55);
  }

  // Click shockwave impulse
  if (uShockwaveStrength > 0.001) {
    vec3 away = pos - uShockwaveOrigin;
    float sDist = max(length(away), 0.04);
    float ring = exp(-pow((sDist - uShockwaveProgress * 3.4) * 2.6, 2.0));
    force += (away / sDist) * ring * (1.0 - uShockwaveProgress) * uShockwaveStrength * 6.5;
  }

  vel = (vel + force * uDelta) * pow(uDamping, max(uDelta * 60.0, 0.01));
  float speed = length(vel);
  if (speed > uMaxSpeed) {
    vel = (vel / speed) * uMaxSpeed;
  }

  gl_FragColor = vec4(vel, 1.0);
}
