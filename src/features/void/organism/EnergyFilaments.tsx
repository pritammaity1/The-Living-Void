import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { DEFAULT_ORGANISM_ANATOMY } from "../config/organismConfig";
import { createFilamentGeometry } from "../geometry/createFilamentGeometry";
import { createFilamentMaterial } from "../materials/createFilamentMaterial";
import type { OrganismMoodSnapshot } from "./Nucleus";

export interface EnergyFilamentsProps {
  resolutionScale?: number;
  reducedMotion?: boolean;
  activity?: number;
  disturbanceLevel?: number;
  qualityLevel?: number;
  moodStateRef?: RefObject<OrganismMoodSnapshot | null>;
}

export function EnergyFilaments({
  resolutionScale = 1,
  reducedMotion = false,
  activity = 0.5,
  disturbanceLevel = 0,
  qualityLevel = 0.65,
  moodStateRef,
}: EnergyFilamentsProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const filamentResult = useMemo(
    () => createFilamentGeometry(DEFAULT_ORGANISM_ANATOMY, resolutionScale),
    [resolutionScale],
  );
  const material = useMemo(() => createFilamentMaterial(), []);

  useEffect(() => {
    return () => {
      filamentResult.geometry.dispose();
    };
  }, [filamentResult]);

  useEffect(() => {
    return () => {
      disposeMaterial(material);
    };
  }, [material]);

  useFrame(({ clock }) => {
    const activeMaterial = meshRef.current?.material as
      | THREE.ShaderMaterial
      | undefined;
    if (!activeMaterial) {
      return;
    }

    const mood = moodStateRef?.current;
    const uniforms = activeMaterial.uniforms;
    uniforms.uTime.value = reducedMotion ? 0 : (mood?.effectiveTime ?? clock.getElapsedTime());
    uniforms.uActivity.value = mood ? mood.filamentActivity : activity;
    uniforms.uDisturbance.value = mood ? mood.disturbanceLevel : disturbanceLevel;
    uniforms.uQualityLevel.value = qualityLevel;
    uniforms.uTransitionWave.value = mood ? mood.transitionWave : 0;
    uniforms.uLayerFocus.value = mood ? mood.filamentFocus : 1;
  });

  return (
    <mesh
      ref={meshRef}
      name="void-organism-filaments"
      geometry={filamentResult.geometry}
      material={material}
      renderOrder={3}
    />
  );
}
