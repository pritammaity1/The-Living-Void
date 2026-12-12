import {
  ParticleFamilyLayer,
  type ParticleFamilyLayerProps,
} from "./CoreParticles";

export type InteractionFamilyLayerProps = Omit<
  ParticleFamilyLayerProps,
  "category"
>;

export function InteractionParticles(props: InteractionFamilyLayerProps) {
  return <ParticleFamilyLayer {...props} category="interaction" />;
}
