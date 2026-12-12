import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { createSeededRandom, randomRange } from "../../../utils/math/seededRandom";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface SceneTransitionsVisualsProps {
  reducedMotion?: boolean;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

const ECHO_COUNT = 4;

/**
 * Band 0 (01 -> 02): Translucent harmonic contour echoes trailing into depth.
 */
function buildEchoGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const echoIndices: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  for (let e = 0; e < ECHO_COUNT; e += 1) {
    const pts: THREE.Vector3[] = [];
    const steps = 48;
    const baseRadius = 1.02 + e * 0.14;

    for (let i = 0; i < steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const lobeMod =
        1 +
        0.16 * Math.sin(a * 3 + e * 0.6) +
        0.09 * Math.cos(a * 5 - e * 0.4);
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * baseRadius * lobeMod,
          Math.sin(a) * baseRadius * lobeMod * 0.86,
          0,
        ),
      );
    }

    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.TubeGeometry(curve, 64, 0.011, 6, true);
    const posAttr = tube.getAttribute("position");
    const uvAttr = tube.getAttribute("uv");
    const idxAttr = tube.getIndex();

    for (let v = 0; v < posAttr.count; v += 1) {
      positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v) - e * 0.55);
      uvs.push(uvAttr.getX(v), uvAttr.getY(v));
      echoIndices.push(e / (ECHO_COUNT - 1));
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
  geo.setAttribute("aEchoIndex", new THREE.Float32BufferAttribute(echoIndices, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Band 1 (02 -> 03): Curved magnetic dipole intake flux arcs wrapping gracefully toward the core poles.
 */
function buildMagneticIntakeGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const phases: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  const rng = createSeededRandom(2039);
  const arcCount = 20;

  for (let i = 0; i < arcCount; i += 1) {
    const phi = (i / arcCount) * Math.PI * 2 + randomRange(rng, -0.14, 0.14);
    const poleSign = i % 2 === 0 ? 1 : -1;
    const outerR = randomRange(rng, 2.05, 2.75);
    const arcHeight = poleSign * randomRange(rng, 0.85, 1.45);
    const swirlSpan = randomRange(rng, 0.42, 0.88);
    const steps = 28;
    const pts: THREE.Vector3[] = [];

    for (let s = 0; s < steps; s += 1) {
      const t = s / (steps - 1);
      // Curved dipole sweep from outer periphery inward toward core pole
      const r = outerR * (1 - t * 0.66);
      const a = phi + t * swirlSpan * poleSign;
      const y = Math.sin(t * Math.PI * 0.88) * arcHeight;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 36, 0.0036, 5, false);
    const posAttr = tube.getAttribute("position");
    const uvAttr = tube.getAttribute("uv");
    const idxAttr = tube.getIndex();
    const phase = i / arcCount;

    for (let v = 0; v < posAttr.count; v += 1) {
      positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      uvs.push(uvAttr.getX(v), uvAttr.getY(v));
      phases.push(phase);
    }

    if (idxAttr) {
      for (let idx = 0; idx < idxAttr.count; idx += 1) {
        indices.push(idxAttr.getX(idx) + vertexOffset);
      }
    }

    vertexOffset += posAttr.count;
    tube.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("aPhase", new THREE.Float32BufferAttribute(phases, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Band 2 (03 -> 04): Eight diagonal rupture ligaments bridging membrane tension to outer field.
 */
function buildRuptureGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const phases: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  const rng = createSeededRandom(3049);
  const count = 8;

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + randomRange(rng, -0.25, 0.25);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const zDrift = randomRange(rng, -0.4, 0.45);

    const p0 = new THREE.Vector3(dirX * 0.78, dirY * 0.72, zDrift * 0.3);
    const p1 = new THREE.Vector3(
      dirX * 1.48 + randomRange(rng, -0.22, 0.22),
      dirY * 1.38 + randomRange(rng, -0.22, 0.22),
      zDrift * 0.7,
    );
    const p2 = new THREE.Vector3(dirX * 2.55, dirY * 2.25, zDrift);

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const tube = new THREE.TubeGeometry(curve, 36, 0.0085, 6, false);
    const posAttr = tube.getAttribute("position");
    const uvAttr = tube.getAttribute("uv");
    const idxAttr = tube.getIndex();
    const phase = i / count;

    for (let v = 0; v < posAttr.count; v += 1) {
      positions.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      uvs.push(uvAttr.getX(v), uvAttr.getY(v));
      phases.push(phase);
    }

    if (idxAttr) {
      for (let idx = 0; idx < idxAttr.count; idx += 1) {
        indices.push(idxAttr.getX(idx) + vertexOffset);
      }
    }

    vertexOffset += posAttr.count;
    tube.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("aPhase", new THREE.Float32BufferAttribute(phases, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Coordinates continuous inter-scene visual transitions:
 * - Band 0 (01->02): Depth-echo contour shells
 * - Band 1 (02->03): Curved magnetic dipole flux intake arcs
 * - Band 2 (03->04): Stretched diagonal rupture ligaments
 */
export function SceneTransitionsVisuals({
  reducedMotion = false,
  moodStateRef,
}: SceneTransitionsVisualsProps) {
  const echoRef = useRef<THREE.Mesh>(null);
  const intakeRef = useRef<THREE.Mesh>(null);
  const ruptureRef = useRef<THREE.Mesh>(null);

  // Band 0: Depth-echo contour shells
  const echoGeo = useMemo(() => buildEchoGeometry(), []);
  const echoMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          attribute float aEchoIndex;
          uniform float uTime;
          uniform float uBand;
          varying vec2 vUv;
          varying float vEcho;
          void main() {
            vUv = uv;
            vEcho = aEchoIndex;
            vec3 pos = position;
            float spread = 1.0 + aEchoIndex * (0.25 + uBand * 0.45);
            pos.xy *= spread;
            pos.x -= aEchoIndex * (0.45 * uBand);
            pos.y += sin(uTime * 1.4 + aEchoIndex * 3.14) * 0.04;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uBand;
          uniform vec3 uViolet;
          uniform vec3 uCyan;
          varying vec2 vUv;
          varying float vEcho;
          void main() {
            float wave = 0.5 + 0.5 * sin(vUv.x * 12.566 - uTime * 2.4 + vEcho * 3.0);
            vec3 color = mix(uViolet, uCyan, (1.0 - vEcho) * 0.45 + wave * 0.25);
            float alpha = clamp((0.28 + wave * 0.42) * (1.0 - vEcho * 0.45) * uBand, 0.0, 0.85);
            gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.0)), alpha);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uBand: { value: 0 },
          uViolet: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uCyan: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  // Band 1: Curved shimmering magnetic dipole flux intake arcs (replaces rigid radial cylinders)
  const intakeGeo = useMemo(() => buildMagneticIntakeGeometry(), []);
  const intakeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          attribute float aPhase;
          uniform float uTime;
          uniform float uBand;
          varying vec2 vUv;
          varying float vPhase;
          void main() {
            vUv = uv;
            vPhase = aPhase;
            vec3 pos = position;
            float sway = sin(uTime * 1.9 + aPhase * 6.2831 + vUv.x * 3.5) * 0.045 * sin(vUv.x * 3.14159);
            pos.y += sway * uBand;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uBand;
          uniform vec3 uViolet;
          uniform vec3 uCyan;
          uniform vec3 uIce;
          varying vec2 vUv;
          varying float vPhase;
          void main() {
            float taper = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.68, 1.0, vUv.x));
            float wave = 0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * 3.4 + vPhase * 9.0);
            float pulse = pow(max(wave, 0.0001), 3.2);
            vec3 color = mix(uViolet, uCyan, 0.35 + pulse * 0.65) + uIce * pulse * 0.45;
            float alpha = clamp((0.12 + pulse * 0.56) * taper * uBand, 0.0, 0.85);
            gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.0)), alpha);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uBand: { value: 0 },
          uViolet: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uCyan: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
          uIce: { value: new THREE.Color(MATERIAL_CONFIG.palette.ice) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  // Band 2: Stretched diagonal rupture ligaments
  const ruptureGeo = useMemo(() => buildRuptureGeometry(), []);
  const ruptureMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          attribute float aPhase;
          uniform float uTime;
          uniform float uBand;
          varying vec2 vUv;
          varying float vPhase;
          void main() {
            vUv = uv;
            vPhase = aPhase;
            vec3 pos = position;
            float snap = sin(vUv.x * 3.14159) * sin(uTime * 5.2 + aPhase * 6.2831) * 0.05 * uBand;
            pos.xy += normalize(pos.xy + vec2(0.0001)) * snap;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uBand;
          uniform vec3 uViolet;
          uniform vec3 uCyan;
          uniform vec3 uIce;
          varying vec2 vUv;
          varying float vPhase;
          void main() {
            float endFade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
            float surge = pow(clamp(0.5 + 0.5 * sin(vUv.x * 14.0 - uTime * 4.4 + vPhase * 6.28), 0.0001, 1.0), 3.0);
            vec3 color = mix(uViolet, uCyan, 0.35 + surge * 0.55) + uIce * surge * 0.55;
            float alpha = clamp((0.32 + surge * 0.6) * endFade * uBand, 0.0, 0.92);
            gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.0)), alpha);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uBand: { value: 0 },
          uViolet: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uCyan: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
          uIce: { value: new THREE.Color(MATERIAL_CONFIG.palette.ice) },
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
      echoGeo.dispose();
      disposeMaterial(echoMat);
      intakeGeo.dispose();
      disposeMaterial(intakeMat);
      ruptureGeo.dispose();
      disposeMaterial(ruptureMat);
    };
  }, [echoGeo, echoMat, intakeGeo, intakeMat, ruptureGeo, ruptureMat]);

  useFrame(({ clock }) => {
    const mood = moodStateRef?.current;
    const t = reducedMotion ? 0 : (mood?.effectiveTime ?? clock.getElapsedTime());
    const bands = mood?.transitionBands ?? [0, 0, 0, 0, 0];

    // Band 0: 01 -> 02 harmonic depth echoes
    if (echoRef.current) {
      const b0 = bands[0];
      echoRef.current.visible = b0 > 0.015;
      const activeEchoMat = echoRef.current.material as
        | THREE.ShaderMaterial
        | undefined;
      if (activeEchoMat) {
        activeEchoMat.uniforms.uTime.value = t;
        activeEchoMat.uniforms.uBand.value = b0;
      }
    }

    // Band 1: 02 -> 03 curved magnetic dipole intake flux arcs
    if (intakeRef.current) {
      const b1 = bands[1];
      intakeRef.current.visible = b1 > 0.015;
      const activeIntakeMat = intakeRef.current.material as
        | THREE.ShaderMaterial
        | undefined;
      if (activeIntakeMat) {
        activeIntakeMat.uniforms.uTime.value = t;
        activeIntakeMat.uniforms.uBand.value = b1;
      }
    }

    // Band 2: 03 -> 04 stretched rupture ligaments
    if (ruptureRef.current) {
      const b2 = bands[2];
      ruptureRef.current.visible = b2 > 0.015;
      const activeRuptureMat = ruptureRef.current.material as
        | THREE.ShaderMaterial
        | undefined;
      if (activeRuptureMat) {
        activeRuptureMat.uniforms.uTime.value = t;
        activeRuptureMat.uniforms.uBand.value = b2;
      }
    }
  });

  return (
    <group name="void-scene-transitions">
      <mesh
        ref={echoRef}
        name="void-transition-echo-shells"
        geometry={echoGeo}
        material={echoMat}
        visible={false}
        renderOrder={1}
      />

      <mesh
        ref={intakeRef}
        name="void-transition-intake-streaks"
        geometry={intakeGeo}
        material={intakeMat}
        visible={false}
        renderOrder={3}
      />

      <mesh
        ref={ruptureRef}
        name="void-transition-rupture-ligaments"
        geometry={ruptureGeo}
        material={ruptureMat}
        visible={false}
        renderOrder={3}
      />
    </group>
  );
}
