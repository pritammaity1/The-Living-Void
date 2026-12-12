import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import type { QualityTier } from "../../../types/rendering.types";
import { sharedPostLensingState } from "./postLensingState";

export interface VoidPostProcessingProps {
  tier: QualityTier;
  disturbanceLevel?: number;
}

const VOID_FINISH_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrainIntensity: { value: 0.022 },
    uChromaticShift: { value: 0.0008 },
    uDisturbance: { value: 0 },
    uAspect: { value: 1.77 },
    uShockUv: { value: new THREE.Vector2(0.5, 0.5) },
    uShockProgress: { value: 0 },
    uShockStrength: { value: 0 },
    uChargeLevel: { value: 0 },
    uScrollProgress: { value: 0 },
    uEnergyLevel: { value: 0.34 },
    uAnamorphicStrength: { value: 0.22 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrainIntensity;
    uniform float uChromaticShift;
    uniform float uDisturbance;
    uniform float uAspect;
    uniform vec2 uShockUv;
    uniform float uShockProgress;
    uniform float uShockStrength;
    uniform float uChargeLevel;
    uniform float uScrollProgress;
    uniform float uEnergyLevel;
    uniform float uAnamorphicStrength;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec3 resolveSceneColorGrade(float s) {
      vec3 c0 = vec3(0.92, 0.99, 1.08); // 01 Awakening: crisp deep-space cyan
      vec3 c1 = vec3(0.94, 0.96, 1.10); // 02 Discovery: cobalt indigo
      vec3 c2 = vec3(0.88, 1.04, 1.10); // 03 Core: surgical ice-cyan
      vec3 c3 = vec3(1.06, 0.92, 1.12); // 04 Disturbance: ultraviolet surge
      vec3 c4 = vec3(1.00, 1.01, 1.07); // 05 Convergence: luminous violet-cyan
      vec3 c5 = vec3(0.97, 0.98, 1.02); // 06 Stillness: silver silence
      float scaled = clamp(s, 0.0, 1.0) * 5.0;
      if (scaled < 1.0) return mix(c0, c1, scaled);
      if (scaled < 2.0) return mix(c1, c2, scaled - 1.0);
      if (scaled < 3.0) return mix(c2, c3, scaled - 2.0);
      if (scaled < 4.0) return mix(c3, c4, scaled - 3.0);
      return mix(c4, c5, scaled - 4.0);
    }

    void main() {
      vec2 sampleUv = vUv;

      // Gravitational spherical lensing wave from active shockwave or Nova release
      vec2 deltaShock = (vUv - uShockUv) * vec2(uAspect, 1.0);
      float sDist = length(deltaShock);
      float waveRadius = uShockProgress * 1.15;
      float ringWave = exp(-pow((sDist - waveRadius) * 14.0, 2.0)) * (1.0 - uShockProgress) * uShockStrength;
      vec2 shockDir = sDist > 0.0005 ? deltaShock / sDist : vec2(0.0);
      sampleUv -= shockDir * (ringWave * 0.022) / vec2(uAspect, 1.0);

      // Subtle inward gravitational compression during Hold-to-Charge
      vec2 centered = vUv - 0.5;
      float radial = length(centered);
      vec2 dir = radial > 0.0001 ? centered / radial : vec2(0.0);
      sampleUv += dir * (uChargeLevel * 0.012 * smoothstep(0.05, 0.7, radial));

      float shift = uChromaticShift * (1.0 + uDisturbance * 1.3 + uChargeLevel * 2.4) * smoothstep(0.18, 0.72, radial) + ringWave * 0.0045;
      float r = texture2D(tDiffuse, clamp(sampleUv + dir * shift, 0.001, 0.999)).r;
      float g = texture2D(tDiffuse, clamp(sampleUv, 0.001, 0.999)).g;
      float b = texture2D(tDiffuse, clamp(sampleUv - dir * shift, 0.001, 0.999)).b;
      vec3 color = vec3(r, g, b);

      // Smooth Gaussian horizontal optical anamorphic flare (6 optimized GPU taps)
      if (uAnamorphicStrength > 0.01) {
        vec3 anamorphic = vec3(0.0);
        float invAsp = 1.0 / max(uAspect, 0.5);
        for (int i = -3; i <= 3; i++) {
          if (i == 0) continue;
          float fi = float(i);
          float off = fi * 0.0055 * invAsp;
          vec3 tap = texture2D(tDiffuse, clamp(sampleUv + vec2(off, 0.0), 0.001, 0.999)).rgb;
          float lum = dot(tap, vec3(0.2126, 0.7152, 0.0722));
          float bright = smoothstep(0.88, 1.65, lum);
          float fall = exp(-fi * fi * 0.34);
          anamorphic += tap * bright * fall;
        }
        color += anamorphic * vec3(0.55, 0.88, 1.0) * (uAnamorphicStrength * (0.048 + uChargeLevel * 0.09 + uEnergyLevel * 0.04));
      }

      if (any(isnan(color)) || any(isinf(color))) {
        color = vec3(0.0);
      }
      color = clamp(color, vec3(0.0), vec3(8.0));

      // Continuous per-scene color-temperature LUT & subtle stillness desaturation
      vec3 gradeTint = resolveSceneColorGrade(uScrollProgress);
      color *= gradeTint;
      float stillnessWeight = smoothstep(0.82, 1.0, uScrollProgress);
      float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color = mix(color, vec3(luma) * vec3(0.96, 0.99, 1.04), stillnessWeight * 0.24);

      // Clean filmic obsidian contrast curve keeping dark void ink-rich
      color = mix(color, smoothstep(0.0, 1.0, color) * (color * 0.25 + 0.82), 0.18);

      float grain = (hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * uGrainIntensity;
      color += grain;

      float vignette = smoothstep(0.95, 0.34, radial);
      color *= mix(0.8, 1.0, vignette);

      gl_FragColor = vec4(max(color, 0.0), 1.0);
    }
  `,
};

interface ComposerResources {
  composer: EffectComposer;
  target: THREE.WebGLRenderTarget;
  bloomPass: UnrealBloomPass;
  finishPass: ShaderPass;
  outputPass: OutputPass;
}

/**
 * Selective HDR Bloom, gravitational shockwave lensing, analog grain, and 4K PNG frame capture.
 */
export function VoidPostProcessing({
  tier,
  disturbanceLevel = 0,
}: VoidPostProcessingProps) {
  const { gl, scene, camera, size } = useThree();
  const isHigh = tier === "high";

  const resourcesRef = useRef<ComposerResources | null>(null);
  const disturbanceRef = useRef(disturbanceLevel);
  const isHighRef = useRef(isHigh);
  const captureRequestedRef = useRef(false);

  useEffect(() => {
    disturbanceRef.current = disturbanceLevel;
  }, [disturbanceLevel]);

  useEffect(() => {
    const handleCapture = () => {
      captureRequestedRef.current = true;
    };
    window.addEventListener("void:capture-frame", handleCapture);
    return () => {
      window.removeEventListener("void:capture-frame", handleCapture);
    };
  }, []);

  useEffect(() => {
    isHighRef.current = isHigh;
    const active = resourcesRef.current;
    if (active) {
      active.bloomPass.strength = isHigh ? 0.24 : 0.16;
      active.bloomPass.radius = isHigh ? 0.36 : 0.28;
    }
  }, [isHigh]);

  useEffect(() => {
    const target = new THREE.WebGLRenderTarget(
      Math.max(1, size.width),
      Math.max(1, size.height),
      {
        type: THREE.HalfFloatType,
        samples: 0,
      },
    );
    const composer = new EffectComposer(gl, target);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
      isHighRef.current ? 0.24 : 0.16,
      isHighRef.current ? 0.36 : 0.28,
      0.8,
    );
    const finishPass = new ShaderPass(VOID_FINISH_SHADER);
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(finishPass);
    composer.addPass(outputPass);

    resourcesRef.current = {
      composer,
      target,
      bloomPass,
      finishPass,
      outputPass,
    };

    return () => {
      resourcesRef.current = null;
      bloomPass.dispose();
      finishPass.dispose();
      outputPass.dispose();
      composer.dispose();
      target.dispose();
    };
    // Keep EffectComposer stable across size/tier tweaks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useEffect(() => {
    const active = resourcesRef.current;
    if (!active) {
      return;
    }
    active.composer.setPixelRatio(gl.getPixelRatio());
    active.composer.setSize(size.width, size.height);
    active.bloomPass.resolution.set(size.width, size.height);
  }, [gl, size.width, size.height]);

  useFrame(({ clock }) => {
    const active = resourcesRef.current;
    if (!active) {
      return;
    }
    const u = active.finishPass.uniforms;
    u.uTime.value = clock.getElapsedTime();
    u.uDisturbance.value = disturbanceRef.current;
    u.uChromaticShift.value = isHighRef.current ? 0.00095 : 0.00045;
    u.uAspect.value = size.width / Math.max(1, size.height);
    (u.uShockUv.value as THREE.Vector2).set(
      sharedPostLensingState.shockUvX,
      sharedPostLensingState.shockUvY,
    );
    u.uShockProgress.value = sharedPostLensingState.shockProgress;
    u.uShockStrength.value = sharedPostLensingState.shockStrength;
    u.uChargeLevel.value = sharedPostLensingState.chargeLevel;
    u.uScrollProgress.value = sharedPostLensingState.scrollProgress;
    u.uEnergyLevel.value = sharedPostLensingState.energyLevel;
    u.uAnamorphicStrength.value = isHighRef.current ? 0.24 : 0.0;

    active.bloomPass.strength =
      (isHighRef.current ? 0.26 : 0.17) +
      disturbanceRef.current * 0.08 +
      sharedPostLensingState.chargeLevel * 0.12;

    active.composer.render();

    if (captureRequestedRef.current) {
      captureRequestedRef.current = false;
      try {
        const dataUrl = gl.domElement.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `the-living-void-${Date.now()}.png`;
        link.click();
      } catch {
        // Ignore security or canvas export failures gracefully.
      }
    }
  }, 1);

  return null;
}
