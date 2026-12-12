import * as THREE from "three";

import type { GPUComputeSupport } from "../../../types/rendering.types";
import type { ParticleDataBundle, SimulationStepContext } from "../../particles/particleTypes";
import { PARTICLE_SIMULATION_CONFIG } from "../config/particleConfig";
import { VOID_SHADERS } from "../shaders";

function createDataTextureFromTriplets(
  triplets: Float32Array,
  textureSize: number,
  type: THREE.TextureDataType,
): THREE.DataTexture {
  const texelCount = textureSize * textureSize;
  const rgba = new Float32Array(texelCount * 4);
  const particleCount = Math.min(texelCount, Math.floor(triplets.length / 3));

  for (let i = 0; i < particleCount; i += 1) {
    const s = i * 3;
    const d = i * 4;
    rgba[d] = triplets[s];
    rgba[d + 1] = triplets[s + 1];
    rgba[d + 2] = triplets[s + 2];
    rgba[d + 3] = 1;
  }

  const texture = new THREE.DataTexture(
    rgba,
    textureSize,
    textureSize,
    THREE.RGBAFormat,
    type === THREE.HalfFloatType ? THREE.FloatType : type,
  );
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

function createSimulationTarget(
  size: number,
  type: THREE.TextureDataType,
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(size, size, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    type,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

/**
 * Ping-pong WebGL render-target particle simulation.
 */
export class GPUSimulation {
  readonly textureSize: number;
  isHealthy = true;

  private readonly simScene: THREE.Scene;
  private readonly simCamera: THREE.OrthographicCamera;
  private readonly quadMesh: THREE.Mesh;
  private readonly quadGeometry: THREE.PlaneGeometry;
  private readonly positionMaterial: THREE.ShaderMaterial;
  private readonly velocityMaterial: THREE.ShaderMaterial;
  private readonly homeTexture: THREE.DataTexture;
  private readonly initialPosTexture: THREE.DataTexture;
  private readonly initialVelTexture: THREE.DataTexture;
  private posTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private velTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private readIndex = 0;
  private seededTargets = false;
  private extensionsChecked = false;

  constructor(bundle: ParticleDataBundle, support: GPUComputeSupport) {
    this.textureSize = bundle.textureSize;
    const targetType =
      support.precision === "float" ? THREE.FloatType : THREE.HalfFloatType;

    this.simScene = new THREE.Scene();
    this.simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeometry = new THREE.PlaneGeometry(2, 2);

    this.homeTexture = createDataTextureFromTriplets(
      bundle.homes,
      this.textureSize,
      THREE.FloatType,
    );
    this.initialPosTexture = createDataTextureFromTriplets(
      bundle.positions,
      this.textureSize,
      THREE.FloatType,
    );
    this.initialVelTexture = createDataTextureFromTriplets(
      bundle.velocities,
      this.textureSize,
      THREE.FloatType,
    );

    this.posTargets = [
      createSimulationTarget(this.textureSize, targetType),
      createSimulationTarget(this.textureSize, targetType),
    ];
    this.velTargets = [
      createSimulationTarget(this.textureSize, targetType),
      createSimulationTarget(this.textureSize, targetType),
    ];

    const resolutionDefine = {
      resolution: `vec2(${this.textureSize.toFixed(1)}, ${this.textureSize.toFixed(1)})`,
    };

    this.velocityMaterial = new THREE.ShaderMaterial({
      vertexShader:
        "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform vec2 resolution;\n${VOID_SHADERS.simulation.velocityFragment}`,
      uniforms: {
        resolution: {
          value: new THREE.Vector2(this.textureSize, this.textureSize),
        },
        uPositionTexture: { value: this.initialPosTexture },
        uVelocityTexture: { value: this.initialVelTexture },
        uHomeTexture: { value: this.homeTexture },
        uTime: { value: 0 },
        uDelta: { value: 0.016 },
        uDamping: { value: PARTICLE_SIMULATION_CONFIG.damping },
        uMaxSpeed: { value: PARTICLE_SIMULATION_CONFIG.maxSpeed },
        uReturnStrength: { value: PARTICLE_SIMULATION_CONFIG.returnStrength },
        uSwirlStrength: { value: 0.35 },
        uTurbulence: { value: 0.25 },
        uRadialExpansion: { value: 1.0 },
        uPointerWorld: { value: new THREE.Vector3() },
        uPointerVelocity: { value: new THREE.Vector3() },
        uPointerActive: { value: 0 },
        uForceWeights: { value: new THREE.Vector4(0.3, 0.2, 0.4, 0.2) },
        uDistortionWeight: { value: 0.2 },
        uShockwaveOrigin: { value: new THREE.Vector3() },
        uShockwaveProgress: { value: 0 },
        uShockwaveStrength: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    void resolutionDefine;

    this.positionMaterial = new THREE.ShaderMaterial({
      vertexShader:
        "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform vec2 resolution;\n${VOID_SHADERS.simulation.positionFragment}`,
      uniforms: {
        resolution: {
          value: new THREE.Vector2(this.textureSize, this.textureSize),
        },
        uPositionTexture: { value: this.initialPosTexture },
        uVelocityTexture: { value: this.initialVelTexture },
        uDelta: { value: 0.016 },
        uMaxBounds: { value: 4.5 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.quadMesh = new THREE.Mesh(this.quadGeometry, this.velocityMaterial);
    this.simScene.add(this.quadMesh);
  }

  step(
    renderer: THREE.WebGLRenderer,
    context: SimulationStepContext,
  ): THREE.Texture | null {
    if (!this.isHealthy) {
      return null;
    }

    const previousTarget = renderer.getRenderTarget();
    const writeIndex = 1 - this.readIndex;

    if (!this.extensionsChecked) {
      this.extensionsChecked = true;
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
        gl.getExtension("EXT_color_buffer_float");
        gl.getExtension("EXT_color_buffer_half_float");
      } else {
        gl.getExtension("OES_texture_float");
        gl.getExtension("OES_texture_half_float");
      }
    }

    try {
      const posReadTex = this.seededTargets
        ? this.posTargets[this.readIndex].texture
        : this.initialPosTexture;
      const velReadTex = this.seededTargets
        ? this.velTargets[this.readIndex].texture
        : this.initialVelTexture;

      // 1. Velocity pass
      const vu = this.velocityMaterial.uniforms;
      vu.uPositionTexture.value = posReadTex;
      vu.uVelocityTexture.value = velReadTex;
      vu.uTime.value = context.time;
      vu.uDelta.value = context.deltaSeconds;
      vu.uSwirlStrength.value = context.modeTarget.swirlStrength;
      vu.uTurbulence.value = context.modeTarget.turbulence;
      vu.uRadialExpansion.value = context.modeTarget.radialExpansion;
      vu.uReturnStrength.value =
        PARTICLE_SIMULATION_CONFIG.returnStrength * context.modeTarget.cohesion;
      (vu.uPointerWorld.value as THREE.Vector3).set(...context.pointerWorld);
      (vu.uPointerVelocity.value as THREE.Vector3).set(
        ...context.pointerVelocity,
      );
      vu.uPointerActive.value = context.pointerActive ? 1 : 0;
      (vu.uForceWeights.value as THREE.Vector4).set(
        context.forceWeights.attraction,
        context.forceWeights.repulsion,
        context.forceWeights.vortex,
        context.forceWeights.wake,
      );
      vu.uDistortionWeight.value = context.forceWeights.distortion;
      (vu.uShockwaveOrigin.value as THREE.Vector3).set(
        ...context.shockwaveOrigin,
      );
      vu.uShockwaveProgress.value = context.shockwaveProgress;
      vu.uShockwaveStrength.value = context.shockwaveStrength;

      this.quadMesh.material = this.velocityMaterial;
      renderer.setRenderTarget(this.velTargets[writeIndex]);
      if (this.readIndex === 0 && !this.seededTargets) {
        const gl = renderer.getContext();
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
          this.isHealthy = false;
          return null;
        }
      }
      renderer.render(this.simScene, this.simCamera);

      // 2. Position pass
      const pu = this.positionMaterial.uniforms;
      pu.uPositionTexture.value = posReadTex;
      pu.uVelocityTexture.value = this.velTargets[writeIndex].texture;
      pu.uDelta.value = context.deltaSeconds;

      this.quadMesh.material = this.positionMaterial;
      renderer.setRenderTarget(this.posTargets[writeIndex]);
      renderer.render(this.simScene, this.simCamera);

      this.readIndex = writeIndex;
      this.seededTargets = true;
      return this.posTargets[this.readIndex].texture;
    } catch {
      this.isHealthy = false;
      return null;
    } finally {
      renderer.setRenderTarget(previousTarget);
    }
  }

  getCurrentPositionTexture(): THREE.Texture {
    return this.seededTargets
      ? this.posTargets[this.readIndex].texture
      : this.initialPosTexture;
  }

  dispose(): void {
    this.posTargets[0].dispose();
    this.posTargets[1].dispose();
    this.velTargets[0].dispose();
    this.velTargets[1].dispose();
    this.homeTexture.dispose();
    this.initialPosTexture.dispose();
    this.initialVelTexture.dispose();
    this.quadGeometry.dispose();
    this.positionMaterial.dispose();
    this.velocityMaterial.dispose();
  }
}
