import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface OrbitalArcsProps {
  reducedMotion?: boolean;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

const ARC_CONFIGS = [
  { rx: 1.48, rz: 1.24, tiltX: 0.42, tiltZ: -0.28, speed: 0.34, phase: 0.0 },
  { rx: 1.66, rz: 1.38, tiltX: -0.52, tiltZ: 0.34, speed: 0.28, phase: 0.23 },
  { rx: 1.82, rz: 1.54, tiltX: 0.22, tiltZ: 0.62, speed: 0.22, phase: 0.47 },
  { rx: 1.58, rz: 1.42, tiltX: -0.78, tiltZ: -0.45, speed: 0.31, phase: 0.68 },
  { rx: 1.94, rz: 1.62, tiltX: 0.64, tiltZ: 0.18, speed: 0.19, phase: 0.85 },
] as const;

function buildOrbitalArcGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const phases: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  for (let a = 0; a < ARC_CONFIGS.length; a += 1) {
    const cfg = ARC_CONFIGS[a];
    const pts: THREE.Vector3[] = [];
    const segments = 48;
    const euler = new THREE.Euler(cfg.tiltX, a * 0.45, cfg.tiltZ);

    for (let i = 0; i < segments; i += 1) {
      const t = (i / segments) * Math.PI * 2;
      const p = new THREE.Vector3(Math.cos(t) * cfg.rx, 0, Math.sin(t) * cfg.rz);
      p.applyEuler(euler);
      pts.push(p);
    }

    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.TubeGeometry(curve, 72, 0.0042, 6, true);
    const posAttr = tube.getAttribute("position");
    const uvAttr = tube.getAttribute("uv");
    const idxAttr = tube.getIndex();

    for (let v = 0; v < posAttr.count; v += 1) {
      positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      uvs.push(uvAttr.getX(v), uvAttr.getY(v));
      phases.push(cfg.phase);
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
  geo.setAttribute("aArcPhase", new THREE.Float32BufferAttribute(phases, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Inclined elliptical light-arcs with traveling energy sparks framing 03 / The Core & Energy mode.
 */
export function OrbitalArcs({
  reducedMotion = false,
  moodStateRef,
}: OrbitalArcsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => buildOrbitalArcGeometry(), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          attribute float aArcPhase;
          varying vec2 vUv;
          varying float vPhase;
          void main() {
            vUv = uv;
            vPhase = aArcPhase;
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
            float travelA = fract(vUv.x - uTime * (0.24 + vPhase * 0.08) + vPhase);
            float travelB = fract(vUv.x + uTime * 0.16 + vPhase * 1.7);

            float sparkA = pow(clamp(1.0 - abs(travelA - 0.5) * 6.5, 0.0001, 1.0), 3.0);
            float sparkB = pow(clamp(1.0 - abs(travelB - 0.5) * 9.0, 0.0001, 1.0), 3.5);
            float ribbonFade = 0.22 + 0.78 * (0.5 + 0.5 * sin(vUv.x * 6.28318 * 2.0 + vPhase * 6.28));

            vec3 color = mix(uVioletColor, uCyanColor, 0.35 + sparkA * 0.65);
            color += uIceColor * (sparkA * 0.9 + sparkB * 0.65);

            float alpha = clamp((ribbonFade * 0.22 + sparkA * 0.78 + sparkB * 0.48) * uVisibility, 0.0, 0.94);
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
    const coreWeight = mood?.sceneWeights[2] ?? 0;
    const energyWeight = mood?.modeWeights[1] ?? 0;
    const layerFocus = mood?.filamentFocus ?? 1;
    const visibility = Math.min(
      1.15,
      (coreWeight * 0.92 + energyWeight * 0.85 + 0.06) * Math.min(1.25, layerFocus),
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

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += dt * (0.09 + energyWeight * 0.24);
      groupRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.22) * 0.08;
    }
  });

  return (
    <group ref={groupRef} name="void-orbital-arcs">
      <mesh ref={meshRef} geometry={geometry} material={material} renderOrder={3} />
    </group>
  );
}
