import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { MATERIAL_CONFIG } from "../config/materialConfig";

export interface AtmosphericEffectsProps {
  energyLevel?: number;
  disturbanceLevel?: number;
  reducedMotion?: boolean;
  enabled?: boolean;
}

/**
 * Restrained radial atmospheric halo framing the organism silhouette.
 */
export function AtmosphericEffects({
  energyLevel = 0.45,
  disturbanceLevel = 0,
  reducedMotion = false,
  enabled = true,
}: AtmosphericEffectsProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(6.5, 6.5), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uEnergy;
          uniform float uDisturbance;
          uniform vec3 uViolet;
          uniform vec3 uCyan;
          varying vec2 vUv;

          void main() {
            vec2 centered = vUv - vec2(0.5);
            float dist = length(centered) * 2.0;
            float halo = exp(-dist * dist * 5.2) * (1.0 - smoothstep(0.7, 1.0, dist));
            float breath = 0.9 + 0.1 * sin(uTime * 0.9);
            vec3 color = mix(uViolet, uCyan, uDisturbance * 0.16 * (1.0 - dist));
            float alpha = halo * (0.08 + uEnergy * 0.08) * breath;
            gl_FragColor = vec4(color, alpha);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 0.45 },
          uDisturbance: { value: 0 },
          uViolet: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uCyan: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      disposeMaterial(material);
    };
  }, [geometry, material]);

  useFrame(({ clock, camera }) => {
    const mesh = meshRef.current;
    if (!mesh || !enabled) {
      return;
    }

    mesh.quaternion.copy(camera.quaternion);
    const activeMaterial = mesh.material as THREE.ShaderMaterial | undefined;
    if (!activeMaterial) {
      return;
    }

    activeMaterial.uniforms.uTime.value = reducedMotion
      ? 0
      : clock.getElapsedTime();
    activeMaterial.uniforms.uEnergy.value = energyLevel;
    activeMaterial.uniforms.uDisturbance.value = disturbanceLevel;
  });

  if (!enabled) {
    return null;
  }

  return (
    <mesh
      ref={meshRef}
      name="void-atmospheric-halo"
      position={[0, 0, -0.45]}
      geometry={geometry}
      material={material}
      renderOrder={-1}
    />
  );
}
