import fbmChunk from "./shaders/common/fbm.glsl?raw";
import lightingChunk from "./shaders/common/lighting.glsl?raw";
import noiseChunk from "./shaders/common/noise.glsl?raw";

import filamentsFragRaw from "./shaders/organism/filaments.frag.glsl?raw";
import filamentsVertRaw from "./shaders/organism/filaments.vert.glsl?raw";
import membraneFragRaw from "./shaders/organism/membrane.frag.glsl?raw";
import membraneVertRaw from "./shaders/organism/membrane.vert.glsl?raw";
import nucleusFragRaw from "./shaders/organism/nucleus.frag.glsl?raw";
import nucleusVertRaw from "./shaders/organism/nucleus.vert.glsl?raw";

import particlesFragRaw from "./shaders/particles/particles.frag.glsl?raw";
import particlesVertRaw from "./shaders/particles/particles.vert.glsl?raw";

import positionSimFragRaw from "./shaders/simulation/position.frag.glsl?raw";
import velocitySimFragRaw from "./shaders/simulation/velocity.frag.glsl?raw";

function assembleShader(source: string): string {
  return source
    .replace("// @void_noise", noiseChunk)
    .replace("// @void_fbm", fbmChunk)
    .replace("// @void_lighting", lightingChunk);
}

export const SHADER_CHUNKS = {
  noise: noiseChunk,
  fbm: fbmChunk,
  lighting: lightingChunk,
} as const;

export const VOID_SHADERS = {
  nucleus: {
    vertex: assembleShader(nucleusVertRaw),
    fragment: assembleShader(nucleusFragRaw),
  },
  membrane: {
    vertex: assembleShader(membraneVertRaw),
    fragment: assembleShader(membraneFragRaw),
  },
  filaments: {
    vertex: assembleShader(filamentsVertRaw),
    fragment: assembleShader(filamentsFragRaw),
  },
  particles: {
    vertex: assembleShader(particlesVertRaw),
    fragment: assembleShader(particlesFragRaw),
  },
  simulation: {
    positionFragment: assembleShader(positionSimFragRaw),
    velocityFragment: assembleShader(velocitySimFragRaw),
  },
} as const;
