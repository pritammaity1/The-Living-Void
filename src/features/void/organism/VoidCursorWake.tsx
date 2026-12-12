import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import type { InteractionFrameState } from "../../interaction/InteractionController";
import { MATERIAL_CONFIG } from "../config/materialConfig";

export interface VoidCursorWakeProps {
  enabled?: boolean;
  reducedMotion?: boolean;
  interactionStateRef?: RefObject<InteractionFrameState | null>;
}

const TRAIL_COUNT = 26;

/**
 * Single-GPU-context luminous pointer wake and click shock ring rendered natively
 * inside VoidCanvas (replaces the second WebGL2 SplashCursor context to eliminate driver stalls).
 */
export function VoidCursorWake({
  enabled = true,
  reducedMotion = false,
  interactionStateRef,
}: VoidCursorWakeProps) {
  const trailRef = useRef<THREE.Points>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const historyRef = useRef(
    Array.from({ length: TRAIL_COUNT }, () => ({
      x: 0,
      y: 0,
      z: 0.45,
      life: 0,
    })),
  );

  const trailGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(TRAIL_COUNT * 3);
    const lives = new Float32Array(TRAIL_COUNT);
    const ratios = new Float32Array(TRAIL_COUNT);
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      ratios[i] = 1 - i / Math.max(1, TRAIL_COUNT - 1);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aLife", new THREE.BufferAttribute(lives, 1));
    geo.setAttribute("aRatio", new THREE.BufferAttribute(ratios, 1));
    return geo;
  }, []);

  const trailMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          attribute float aLife;
          attribute float aRatio;
          varying float vLife;
          varying float vRatio;
          void main() {
            vLife = aLife;
            vRatio = aRatio;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp((10.0 + 34.0 * aRatio) * max(aLife, 0.0) * (3.6 / max(1.0, -mv.z)), 0.0, 48.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uCyan;
          uniform vec3 uViolet;
          uniform vec3 uIce;
          varying float vLife;
          varying float vRatio;
          void main() {
            if (vLife <= 0.01) discard;
            vec2 p = gl_PointCoord - 0.5;
            float d = length(p);
            if (d > 0.5) discard;
            float glow = exp(-d * d * 14.0);
            float core = exp(-d * d * 42.0);
            vec3 color = mix(uViolet, uCyan, vRatio * 0.78) + uIce * core * 0.45;
            float alpha = glow * vLife * (0.28 + 0.48 * vRatio);
            gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(4.0)), clamp(alpha, 0.0, 0.85));
          }
        `,
        uniforms: {
          uCyan: { value: new THREE.Color(MATERIAL_CONFIG.palette.signalCyan) },
          uViolet: { value: new THREE.Color(MATERIAL_CONFIG.palette.energyViolet) },
          uIce: { value: new THREE.Color(MATERIAL_CONFIG.palette.ice) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const ringGeo = useMemo(() => new THREE.RingGeometry(0.14, 0.175, 48), []);
  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: MATERIAL_CONFIG.palette.signalCyan,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      trailGeo.dispose();
      disposeMaterial(trailMat);
      ringGeo.dispose();
      disposeMaterial(ringMat);
    };
  }, [trailGeo, trailMat, ringGeo, ringMat]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const live = interactionStateRef?.current;
    const isActive = Boolean(enabled && !reducedMotion && live);

    if (trailRef.current) {
      trailRef.current.visible = isActive;
      if (isActive && live) {
        const ptr = live.pointerWorld;
        const speed = live.pointerVelocity.length();
        const history = historyRef.current;
        const head = history[0];
        const movedDist = Math.hypot(ptr.x - head.x, ptr.y - head.y);

        // Shift trail downward
        for (let i = TRAIL_COUNT - 1; i > 0; i -= 1) {
          const prev = history[i - 1];
          const curr = history[i];
          curr.x += (prev.x - curr.x) * Math.min(1, dt * 26);
          curr.y += (prev.y - curr.y) * Math.min(1, dt * 26);
          curr.z = 0.45;
          curr.life = Math.max(0, prev.life * 0.94 - dt * 0.45);
        }

        head.x = ptr.x;
        head.y = ptr.y;
        head.z = 0.45;
        const energy =
          live.pointerActive > 0.05
            ? Math.min(1, 0.28 + movedDist * 3.8 + speed * 0.14)
            : 0;
        head.life = Math.max(head.life * 0.88 - dt * 0.65, energy);

        const activeGeo = trailRef.current.geometry;
        const posAttr = activeGeo.getAttribute("position") as THREE.BufferAttribute;
        const lifeAttr = activeGeo.getAttribute("aLife") as THREE.BufferAttribute;
        for (let i = 0; i < TRAIL_COUNT; i += 1) {
          const node = history[i];
          posAttr.setXYZ(i, node.x, node.y, node.z);
          lifeAttr.setX(i, node.life);
        }
        posAttr.needsUpdate = true;
        lifeAttr.needsUpdate = true;
      }
    }

    if (ringRef.current) {
      const shock =
        isActive && live && live.shockwaveStrength > 0.02
          ? (1 - live.shockwaveProgress) * live.shockwaveStrength
          : 0;
      ringRef.current.visible = shock > 0.02;
      if (ringRef.current.visible && live) {
        ringRef.current.position.set(
          live.shockwaveOrigin.x,
          live.shockwaveOrigin.y,
          0.42,
        );
        const s = 0.45 + live.shockwaveProgress * 5.2;
        ringRef.current.scale.setScalar(s);
        const activeRingMat = ringRef.current.material as
          | THREE.MeshBasicMaterial
          | undefined;
        if (activeRingMat) {
          activeRingMat.opacity = Math.min(0.65, shock * 0.65);
        }
      }
    }
  });

  return (
    <group name="void-cursor-wake">
      <points
        ref={trailRef}
        geometry={trailGeo}
        material={trailMat}
        frustumCulled={false}
        renderOrder={8}
      />
      <mesh
        ref={ringRef}
        geometry={ringGeo}
        material={ringMat}
        visible={false}
        renderOrder={8}
      />
    </group>
  );
}
