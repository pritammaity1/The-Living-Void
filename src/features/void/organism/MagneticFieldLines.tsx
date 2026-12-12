import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { createSeededRandom, randomRange } from "../../../utils/math/seededRandom";
import type { InteractionFrameState } from "../../interaction/InteractionController";
import { MATERIAL_CONFIG } from "../config/materialConfig";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface MagneticFieldLinesProps {
  reducedMotion?: boolean;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

function buildDipoleArcGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const arcTs: number[] = [];
  const seeds: number[] = [];

  const shells = [
    { count: 10, radius: 1.92, tiltX: 0.14 },
    { count: 8, radius: 2.58, tiltX: -0.18 },
  ];
  const steps = 38;

  for (let s = 0; s < shells.length; s += 1) {
    const shell = shells[s];
    const tiltMat = new THREE.Matrix4().makeRotationX(shell.tiltX);

    for (let l = 0; l < shell.count; l += 1) {
      const phi = (l / shell.count) * Math.PI * 2 + s * 0.24;
      const loopSeed = (s * 10 + l) / 18;

      for (let i = 0; i < steps; i += 1) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const th0 = (0.14 + t0 * 0.72) * Math.PI;
        const th1 = (0.14 + t1 * 0.72) * Math.PI;

        const r0 = shell.radius * Math.pow(Math.sin(th0), 2);
        const r1 = shell.radius * Math.pow(Math.sin(th1), 2);

        const p0 = new THREE.Vector3(
          r0 * Math.sin(th0) * Math.cos(phi),
          r0 * Math.cos(th0),
          r0 * Math.sin(th0) * Math.sin(phi),
        ).applyMatrix4(tiltMat);

        const p1 = new THREE.Vector3(
          r1 * Math.sin(th1) * Math.cos(phi),
          r1 * Math.cos(th1),
          r1 * Math.sin(th1) * Math.sin(phi),
        ).applyMatrix4(tiltMat);

        positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
        arcTs.push(t0, t1);
        seeds.push(loopSeed, loopSeed);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aArcT", new THREE.Float32BufferAttribute(arcTs, 1));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  geo.computeBoundingSphere();
  return geo;
}

function buildFluxNeedleGeometry(count = 220): THREE.BufferGeometry {
  const rng = createSeededRandom(8842);
  const positions: number[] = [];
  const centers: number[] = [];
  const baseDirs: number[] = [];
  const sides: number[] = [];
  const seeds: number[] = [];

  for (let i = 0; i < count; i += 1) {
    const phi = randomRange(rng, 0, Math.PI * 2);
    const radius = randomRange(rng, 1.48, 3.25);
    const height = randomRange(rng, -0.78, 0.78);
    const cx = Math.cos(phi) * radius;
    const cy = height;
    const cz = Math.sin(phi) * radius;

    // Ideal dipole vector B(r) with north-south axis along +Y
    const rLen = Math.max(0.01, Math.hypot(cx, cy, cz));
    const rx = cx / rLen;
    const ry = cy / rLen;
    const rz = cz / rLen;
    const bx = 3 * ry * rx;
    const by = 3 * ry * ry - 1;
    const bz = 3 * ry * rz;
    const bLen = Math.max(0.001, Math.hypot(bx, by, bz));
    const dx = bx / bLen;
    const dy = by / bLen;
    const dz = bz / bLen;

    const halfLen = randomRange(rng, 0.045, 0.095);
    const seed = rng();

    positions.push(
      cx - dx * halfLen,
      cy - dy * halfLen,
      cz - dz * halfLen,
      cx + dx * halfLen,
      cy + dy * halfLen,
      cz + dz * halfLen,
    );
    centers.push(cx, cy, cz, cx, cy, cz);
    baseDirs.push(dx, dy, dz, dx, dy, dz);
    sides.push(-1, 1);
    seeds.push(seed, seed);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aCenter", new THREE.Float32BufferAttribute(centers, 3));
  geo.setAttribute("aBaseDir", new THREE.Float32BufferAttribute(baseDirs, 3));
  geo.setAttribute("aSide", new THREE.Float32BufferAttribute(sides, 1));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  geo.computeBoundingSphere();
  return geo;
}

const DIPOLE_VERT = `
  attribute float aArcT;
  attribute float aSeed;

  uniform float uTime;
  uniform float uChargeLevel;
  uniform vec3 uPointerWorld;
  uniform float uPointerActive;
  uniform float uShockProgress;
  uniform float uShockStrength;

  varying float vArcT;
  varying float vSeed;
  varying float vPtrHeat;

  void main() {
    vArcT = aArcT;
    vSeed = aSeed;

    vec3 pos = position;
    float poleEnvelope = sin(aArcT * 3.14159265);

    // Subtle compression along magnetic poles during Hold-to-Charge
    pos *= 1.0 - uChargeLevel * 0.22 * poleEnvelope;

    // Gentle magnetic deflection toward pointer
    float distPtr = distance(pos, uPointerWorld);
    float ptrPull = (1.0 - smoothstep(0.0, 2.2, distPtr)) * uPointerActive * poleEnvelope;
    pos = mix(pos, uPointerWorld * 0.72 + pos * 0.28, ptrPull * 0.24);
    vPtrHeat = ptrPull;

    // Outward pulse ripple on shockwave
    float wave = exp(-pow((length(pos) - uShockProgress * 3.4) * 2.6, 2.0)) * (1.0 - uShockProgress) * uShockStrength;
    pos += normalize(pos + vec3(0.0001)) * wave * 0.28 * poleEnvelope;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const DIPOLE_FRAG = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uChargeLevel;
  uniform vec3 uVioletColor;
  uniform vec3 uCyanColor;

  varying float vArcT;
  varying float vSeed;
  varying float vPtrHeat;

  void main() {
    float poleFade = pow(max(sin(vArcT * 3.14159265), 0.0001), 0.8);
    float fluxWave = 0.5 + 0.5 * sin(vArcT * 16.0 - uTime * (2.1 + uChargeLevel * 3.4) + vSeed * 12.0);
    float pulsePacket = pow(max(fluxWave, 0.0001), 3.6);

    vec3 color = mix(uVioletColor, uCyanColor, clamp(0.28 + pulsePacket * 0.55 + vPtrHeat * 0.75 + uChargeLevel * 0.45, 0.0, 1.0));
    float alpha = uOpacity * poleFade * (0.14 + pulsePacket * 0.48 + vPtrHeat * 0.42 + uChargeLevel * 0.25);

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.85));
  }
`;

const NEEDLE_VERT = `
  attribute vec3 aCenter;
  attribute vec3 aBaseDir;
  attribute float aSide;
  attribute float aSeed;

  uniform float uTime;
  uniform float uChargeLevel;
  uniform vec3 uPointerWorld;
  uniform float uPointerActive;
  uniform float uShockProgress;
  uniform float uShockStrength;

  varying float vSeed;
  varying float vPtrHeat;
  varying float vEndFade;

  void main() {
    vSeed = aSeed;
    vEndFade = aSide;

    vec3 center = aCenter;
    float rLen = length(center);
    center *= 1.0 - uChargeLevel * 0.16;

    // Outward ripple during shockwave
    float shockBand = exp(-pow((rLen - uShockProgress * 3.8) * 2.4, 2.0)) * (1.0 - uShockProgress) * uShockStrength;
    center += normalize(center + vec3(0.0001)) * shockBand * 0.22;

    vec3 toPtr = uPointerWorld - center;
    float ptrDist = max(0.08, length(toPtr));
    float ptrHeat = (1.0 - smoothstep(0.0, 2.4, ptrDist)) * uPointerActive;
    vPtrHeat = ptrHeat;

    vec3 ptrDir = toPtr / ptrDist;
    vec3 chargeDir = normalize(-center + vec3(0.0001));
    vec3 aligned = normalize(
      mix(aBaseDir, ptrDir, clamp(ptrHeat * 0.85, 0.0, 0.9)) +
      chargeDir * uChargeLevel * 0.65
    );

    float halfLen = 0.026 + aSeed * 0.024 + ptrHeat * 0.032 + uChargeLevel * 0.024;
    vec3 pos = center + aligned * (aSide * halfLen);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const NEEDLE_FRAG = `
  uniform float uOpacity;
  uniform float uChargeLevel;
  uniform vec3 uVioletColor;
  uniform vec3 uCyanColor;

  varying float vSeed;
  varying float vPtrHeat;
  varying float vEndFade;

  void main() {
    float tipSoft = 1.0 - abs(vEndFade) * 0.55;
    vec3 color = mix(uVioletColor, uCyanColor, clamp(0.22 + vPtrHeat * 0.78 + uChargeLevel * 0.45, 0.0, 1.0));
    float alpha = uOpacity * tipSoft * (0.2 + 0.34 * vSeed + vPtrHeat * 0.55 + uChargeLevel * 0.28);
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.85));
  }
`;

/**
 * Opening-act 3D Magnetic Dipole Flux Field & cursor-reactive vector lattice.
 * Dominates 01 / Awakening, reacts dynamically to pointer & hold-charge, and fades cleanly during scroll.
 */
export function MagneticFieldLines({
  reducedMotion = false,
  interactionStateRef,
  moodStateRef,
}: MagneticFieldLinesProps) {
  const groupRef = useRef<THREE.Group>(null);
  const arcsRef = useRef<THREE.LineSegments>(null);
  const needlesRef = useRef<THREE.LineSegments>(null);

  const dipoleGeo = useMemo(() => buildDipoleArcGeometry(), []);
  const needleGeo = useMemo(() => buildFluxNeedleGeometry(220), []);

  const dipoleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: DIPOLE_VERT,
        fragmentShader: DIPOLE_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.8 },
          uChargeLevel: { value: 0 },
          uPointerWorld: { value: new THREE.Vector3(0, 0, 0) },
          uPointerActive: { value: 0 },
          uShockProgress: { value: 0 },
          uShockStrength: { value: 0 },
          uVioletColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uCyanColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const needleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: NEEDLE_VERT,
        fragmentShader: NEEDLE_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.7 },
          uChargeLevel: { value: 0 },
          uPointerWorld: { value: new THREE.Vector3(0, 0, 0) },
          uPointerActive: { value: 0 },
          uShockProgress: { value: 0 },
          uShockStrength: { value: 0 },
          uVioletColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.lavender) },
          uCyanColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      dipoleGeo.dispose();
      needleGeo.dispose();
      disposeMaterial(dipoleMat);
      disposeMaterial(needleMat);
    };
  }, [dipoleGeo, needleGeo, dipoleMat, needleMat]);

  useFrame(({ clock }, rawDelta) => {
    const mood = moodStateRef?.current;
    const live = interactionStateRef?.current;
    const t = reducedMotion ? 0 : (mood?.effectiveTime ?? clock.getElapsedTime());
    const dt = Math.min(rawDelta, 0.05);

    const awakeningPresence = mood
      ? Math.min(
          1,
          mood.sceneWeights[0] * 0.96 +
            mood.sceneWeights[1] * 0.28 +
            mood.transitionBands[0] * 0.48 +
            mood.modeWeights[1] * 0.35 +
            (live?.chargeLevel ?? 0) * 0.45,
        )
      : 0.92;

    if (groupRef.current) {
      groupRef.current.visible = awakeningPresence > 0.015;
      if (!reducedMotion && groupRef.current.visible) {
        groupRef.current.rotation.y += dt * (0.045 + (live?.chargeLevel ?? 0) * 0.14);
      }
    }

    const activeDipoleMat = arcsRef.current?.material as
      | THREE.ShaderMaterial
      | undefined;
    if (activeDipoleMat) {
      const u = activeDipoleMat.uniforms;
      u.uTime.value = t;
      u.uOpacity.value = awakeningPresence * 0.78;
      u.uChargeLevel.value = live?.chargeLevel ?? 0;
      u.uPointerActive.value = live?.pointerActive ?? 0;
      u.uShockProgress.value = live?.shockwaveProgress ?? 0;
      u.uShockStrength.value = live?.shockwaveStrength ?? 0;
      if (live?.pointerWorld) {
        (u.uPointerWorld.value as THREE.Vector3).copy(live.pointerWorld);
      }
    }

    const activeNeedleMat = needlesRef.current?.material as
      | THREE.ShaderMaterial
      | undefined;
    if (activeNeedleMat) {
      const u = activeNeedleMat.uniforms;
      u.uTime.value = t;
      u.uOpacity.value = awakeningPresence * 0.68;
      u.uChargeLevel.value = live?.chargeLevel ?? 0;
      u.uPointerActive.value = live?.pointerActive ?? 0;
      u.uShockProgress.value = live?.shockwaveProgress ?? 0;
      u.uShockStrength.value = live?.shockwaveStrength ?? 0;
      if (live?.pointerWorld) {
        (u.uPointerWorld.value as THREE.Vector3).copy(live.pointerWorld);
      }
    }
  });

  return (
    <group ref={groupRef} name="void-magnetic-field">
      <lineSegments
        ref={arcsRef}
        geometry={dipoleGeo}
        material={dipoleMat}
        renderOrder={-1}
      />
      <lineSegments
        ref={needlesRef}
        geometry={needleGeo}
        material={needleMat}
        renderOrder={0}
      />
    </group>
  );
}
