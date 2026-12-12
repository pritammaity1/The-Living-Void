import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface SpiralStreamsProps {
  reducedMotion?: boolean;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

function buildSpiralGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const phases: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  const armCount = 4;
  for (let arm = 0; arm < armCount; arm += 1) {
    const baseAngle = (arm / armCount) * Math.PI * 2;
    const isMajor = arm % 2 === 0;
    const points: THREE.Vector3[] = [];
    const steps = 40;

    for (let i = 0; i < steps; i += 1) {
      const t = i / (steps - 1);
      const radius = 0.72 + t * 2.15;
      const angle = baseAngle + t * Math.PI * 2.35;
      const yOffset = Math.sin(t * Math.PI * 1.5 + arm) * (isMajor ? 0.34 : 0.48) - (t - 0.5) * 0.25;
      points.push(
        new THREE.Vector3(Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius),
      );
    }

    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.TubeGeometry(curve, 72, isMajor ? 0.0042 : 0.0024, 5, false);
    const posAttr = tube.getAttribute("position");
    const uvAttr = tube.getAttribute("uv");
    const idxAttr = tube.getIndex();
    const phaseVal = arm / armCount;

    for (let v = 0; v < posAttr.count; v += 1) {
      positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      uvs.push(uvAttr.getX(v), uvAttr.getY(v));
      phases.push(phaseVal);
    }

    if (idxAttr) {
      for (let i = 0; i < idxAttr.count; i += 1) {
        indices.push(idxAttr.getX(i) + vertexOffset);
      }
    }

    vertexOffset += posAttr.count;
    tube.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("aStreamPhase", new THREE.Float32BufferAttribute(phases, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Twin sweeping spiral accretion streams framing 05 / Convergence & Spiral mode.
 */
export function SpiralStreams({
  reducedMotion = false,
  moodStateRef,
}: SpiralStreamsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => buildSpiralGeometry(), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          attribute float aStreamPhase;
          varying vec2 vUv;
          varying float vPhase;
          void main() {
            vUv = uv;
            vPhase = aStreamPhase;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uVisibility;
          uniform vec3 uVioletColor;
          uniform vec3 uCyanColor;
          uniform vec3 uIceColor;
          varying vec2 vUv;
          varying float vPhase;

          void main() {
            // Taper ends cleanly and add high-frequency filament streaks so ribbons read like fine energy streams
            float endMask = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.68, 1.0, vUv.x));
            float streamPulse = pow(clamp(0.5 + 0.5 * sin(vUv.x * 26.0 + uTime * 2.8 + vPhase * 6.2831), 0.0001, 1.0), 4.0);
            float coreThread = 1.0 - smoothstep(0.0, 0.45, abs(vUv.y - 0.5) * 2.0);

            vec3 color = mix(uVioletColor, uCyanColor, 0.32 + (1.0 - vUv.x) * 0.48);
            color += uIceColor * streamPulse * 0.65;

            float alpha = clamp((0.18 + streamPulse * 0.56) * endMask * (0.4 + 0.6 * coreThread) * uVisibility, 0.0, 0.82);
            gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.0)), alpha);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uVisibility: { value: 0 },
          uVioletColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uCyanColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
          uIceColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.ice) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      disposeMaterial(material);
    };
  }, [geometry, material]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const mood = moodStateRef?.current;
    const convergenceWeight = mood?.sceneWeights[4] ?? 0;
    const disturbToConvBand = mood?.transitionBands[3] ?? 0;
    const spiralWeight = mood?.modeWeights[3] ?? 0;

    const visibility = Math.min(
      1.2,
      convergenceWeight * 0.85 + disturbToConvBand * 0.9 + spiralWeight * 0.95,
    );
    const activeMaterial = meshRef.current?.material as
      | THREE.ShaderMaterial
      | undefined;
    if (activeMaterial) {
      activeMaterial.uniforms.uTime.value = reducedMotion
        ? 0
        : clock.getElapsedTime();
      activeMaterial.uniforms.uVisibility.value = visibility;
    }

    if (groupRef.current) {
      groupRef.current.visible = visibility > 0.015;
      if (!reducedMotion && groupRef.current.visible) {
        groupRef.current.rotation.y -=
          dt * (0.28 + disturbToConvBand * 0.52 + spiralWeight * 0.65);
        groupRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.35) * 0.08;
      }
    }
  });

  return (
    <group ref={groupRef} name="void-spiral-streams" rotation={[0.24, 0, -0.18]}>
      <mesh ref={meshRef} geometry={geometry} material={material} renderOrder={2} />
    </group>
  );
}
