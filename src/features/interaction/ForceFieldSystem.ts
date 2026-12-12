import type { SceneId } from "../../types/experience.types";
import type { ForceFieldParameters } from "../../types/interaction.types";
import { clamp, lerp } from "../../utils/math/interpolation";
import {
  vec3ClampMagnitude,
  vec3Cross,
  vec3Length,
  vec3Normalize,
  vec3Subtract,
} from "../../utils/math/vector";
import { SCENE_FORCE_PROFILES } from "./interactionConfig";

export class ForceFieldSystem {
  getParametersForScene(sceneId: SceneId): ForceFieldParameters {
    return SCENE_FORCE_PROFILES[sceneId] ?? SCENE_FORCE_PROFILES.awakening;
  }

  interpolateParameters(
    from: ForceFieldParameters,
    to: ForceFieldParameters,
    t: number,
  ): ForceFieldParameters {
    const safeT = clamp(t, 0, 1);
    return {
      radius: lerp(from.radius, to.radius, safeT),
      maxStrength: lerp(from.maxStrength, to.maxStrength, safeT),
      falloffExponent: lerp(from.falloffExponent, to.falloffExponent, safeT),
      weights: {
        attraction: lerp(from.weights.attraction, to.weights.attraction, safeT),
        repulsion: lerp(from.weights.repulsion, to.weights.repulsion, safeT),
        vortex: lerp(from.weights.vortex, to.weights.vortex, safeT),
        wake: lerp(from.weights.wake, to.weights.wake, safeT),
        distortion: lerp(from.weights.distortion, to.weights.distortion, safeT),
      },
    };
  }

  /**
   * Evaluates bounded net five-force vector (Attraction, Repulsion, Vortex, Wake, Distortion).
   */
  computeForceAtPoint(
    point: readonly [number, number, number],
    pointerWorld: readonly [number, number, number],
    pointerVelocity: readonly [number, number, number],
    params: ForceFieldParameters,
    timeSeconds = 0,
  ): [number, number, number] {
    const toPointer = vec3Subtract(pointerWorld, point);
    const distance = vec3Length(toPointer);

    if (distance >= params.radius || params.radius <= 1e-5) {
      return [0, 0, 0];
    }

    const normalizedDist = clamp(distance / params.radius, 0, 1);
    const falloff = Math.pow(1 - normalizedDist, params.falloffExponent);
    const dir =
      distance > 1e-5 ? vec3Normalize(toPointer) : ([0, 1, 0] as const);

    const netRadial =
      (params.weights.attraction - params.weights.repulsion) * falloff;
    const vortexVec = vec3Cross([0, 1, 0], dir);
    const vortexGain = params.weights.vortex * falloff;
    const wakeGain = params.weights.wake * falloff;
    const distortion =
      Math.sin(point[0] * 3.1 + point[1] * 2.4 + timeSeconds * 2.1) *
      params.weights.distortion *
      falloff;

    const rawForce: [number, number, number] = [
      dir[0] * netRadial +
        vortexVec[0] * vortexGain +
        pointerVelocity[0] * wakeGain +
        distortion,
      dir[1] * netRadial +
        vortexVec[1] * vortexGain +
        pointerVelocity[1] * wakeGain +
        distortion * 0.6,
      dir[2] * netRadial +
        vortexVec[2] * vortexGain +
        pointerVelocity[2] * wakeGain -
        distortion,
    ];

    return vec3ClampMagnitude(rawForce, params.maxStrength);
  }
}
