import {
  ParticleFamilyLayer,
  type ParticleFamilyLayerProps,
} from "./CoreParticles";

export type SubFamilyLayerProps = Omit<ParticleFamilyLayerProps, "category">;

export function MembraneParticles(props: SubFamilyLayerProps) {
  return <ParticleFamilyLayer {...props} category="membrane" />;
}
