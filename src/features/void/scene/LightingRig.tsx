import { MATERIAL_CONFIG } from "../config/materialConfig";

export interface LightingRigProps {
  energyLevel?: number;
  disturbanceLevel?: number;
}

/**
 * Restrained dark-void lighting supporting the organism's internal GLSL glow.
 */
export function LightingRig({
  energyLevel = 0.45,
  disturbanceLevel = 0,
}: LightingRigProps) {
  return (
    <group name="void-lighting-rig">
      <ambientLight
        color={MATERIAL_CONFIG.palette.deepSurface}
        intensity={0.45}
      />
      <pointLight
        position={[2.4, 2.1, 2.8]}
        color={MATERIAL_CONFIG.palette.energyViolet}
        intensity={1.6 + energyLevel * 1.4}
        distance={14}
        decay={2}
      />
      <pointLight
        position={[-2.6, -1.4, 1.9]}
        color={MATERIAL_CONFIG.palette.signalCyan}
        intensity={0.65 + disturbanceLevel * 1.3}
        distance={12}
        decay={2}
      />
    </group>
  );
}
