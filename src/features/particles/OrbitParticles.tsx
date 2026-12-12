import {
  ParticleFamilyLayer,
  type ParticleFamilyLayerProps,
} from "./CoreParticles";

export type OrbitFamilyLayerProps = Omit<ParticleFamilyLayerProps, "category">;

export function OrbitParticles(props: OrbitFamilyLayerProps) {
  return <ParticleFamilyLayer {...props} category="orbit" />;
}
