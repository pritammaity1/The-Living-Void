import type { QualityTier } from "../../../types/rendering.types";
import { AmbientParticles } from "../environment/AmbientParticles";
import { AtmosphericEffects } from "../environment/AtmosphericEffects";
import { BackgroundField } from "../environment/BackgroundField";

export interface EnvironmentProps {
  tier: QualityTier;
  energyLevel?: number;
  disturbanceLevel?: number;
  reducedMotion?: boolean;
}

const AMBIENT_COUNT_BY_TIER: Record<QualityTier, number> = {
  low: 90,
  medium: 180,
  high: 340,
};

export function Environment({
  tier,
  energyLevel = 0.45,
  disturbanceLevel = 0,
  reducedMotion = false,
}: EnvironmentProps) {
  return (
    <group name="void-environment">
      <BackgroundField />
      <AmbientParticles
        count={AMBIENT_COUNT_BY_TIER[tier]}
        reducedMotion={reducedMotion}
      />
      <AtmosphericEffects
        enabled={tier !== "low"}
        energyLevel={energyLevel}
        disturbanceLevel={disturbanceLevel}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}
