import type { ParticleDataBundle, SimulationStepContext } from "../../particles/particleTypes";
import { PARTICLE_SIMULATION_CONFIG } from "../config/particleConfig";

/**
 * Zero-allocation CPU simulation fallback mirroring the GPU force model.
 */
export class CPUSimulationFallback {
  private readonly count: number;
  private readonly positions: Float32Array;
  private readonly velocities: Float32Array;
  private readonly homes: Float32Array;

  constructor(bundle: ParticleDataBundle) {
    this.count = bundle.count;
    this.positions = bundle.positions;
    this.velocities = bundle.velocities;
    this.homes = bundle.homes;
  }

  step(context: SimulationStepContext): Float32Array {
    const dt = context.deltaSeconds;
    if (dt <= 0) {
      return this.positions;
    }

    const damping = Math.pow(
      PARTICLE_SIMULATION_CONFIG.damping,
      Math.max(dt * 60, 0.01),
    );
    const maxSpeed = PARTICLE_SIMULATION_CONFIG.maxSpeed;
    const maxSpeedSq = maxSpeed * maxSpeed;
    const returnStrength =
      PARTICLE_SIMULATION_CONFIG.returnStrength * context.modeTarget.cohesion;
    const radialExpansion = context.modeTarget.radialExpansion;
    const swirl = context.modeTarget.swirlStrength * 0.45;
    const turbulence = context.modeTarget.turbulence * 0.35;

    const [pxPtr, pyPtr, pzPtr] = context.pointerWorld;
    const [vxPtr, vyPtr, vzPtr] = context.pointerVelocity;
    const [sx, sy, sz] = context.shockwaveOrigin;
    const hasShockwave = context.shockwaveStrength > 0.001;
    const shockRadius = context.shockwaveProgress * 3.0;

    for (let i = 0; i < this.count; i += 1) {
      const idx = i * 3;
      let x = this.positions[idx];
      let y = this.positions[idx + 1];
      let z = this.positions[idx + 2];

      const hx = this.homes[idx] * radialExpansion;
      const hy = this.homes[idx + 1] * radialExpansion;
      const hz = this.homes[idx + 2] * radialExpansion;

      let fx = (hx - x) * returnStrength;
      let fy = (hy - y) * returnStrength;
      let fz = (hz - z) * returnStrength;

      // Tangential swirl around Y
      const radialLen = Math.hypot(-z, x);
      if (radialLen > 0.001) {
        fx += (-z / radialLen) * swirl;
        fz += (x / radialLen) * swirl;
      }

      // Deterministic lightweight turbulence
      const phase = context.time * 0.7 + i * 0.13;
      fx += Math.sin(phase + y) * turbulence;
      fy += Math.cos(phase * 0.8 + x) * turbulence * 0.6;
      fz += Math.sin(phase * 1.1 + z) * turbulence;

      // Pointer five-force field
      if (context.pointerActive) {
        const dx = pxPtr - x;
        const dy = pyPtr - y;
        const dz = pzPtr - z;
        const dist = Math.max(Math.hypot(dx, dy, dz), 0.05);
        if (dist < 2.4) {
          const t = 1 - dist / 2.4;
          const falloff = t * t * (3 - 2 * t);
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;

          const netRadial =
            context.forceWeights.attraction * 1.8 -
            context.forceWeights.repulsion * 2.2;
          fx += nx * netRadial * falloff;
          fy += ny * netRadial * falloff;
          fz += nz * netRadial * falloff;

          // Vortex cross (0, 1, 0) × dir = (nz, 0, -nx)
          const vortexGain = context.forceWeights.vortex * 2.0 * falloff;
          fx += nz * vortexGain;
          fz += -nx * vortexGain;

          // Wake
          const wakeGain = context.forceWeights.wake * 1.1 * falloff;
          fx += vxPtr * wakeGain;
          fy += vyPtr * wakeGain;
          fz += vzPtr * wakeGain;
        }
      }

      // Click shockwave
      if (hasShockwave) {
        const ax = x - sx;
        const ay = y - sy;
        const az = z - sz;
        const sDist = Math.max(Math.hypot(ax, ay, az), 0.04);
        const diff = (sDist - shockRadius) * 3.0;
        const ring = Math.exp(-diff * diff);
        const pulse =
          ring * (1 - context.shockwaveProgress) * context.shockwaveStrength * 4.5;
        fx += (ax / sDist) * pulse;
        fy += (ay / sDist) * pulse;
        fz += (az / sDist) * pulse;
      }

      let vx = (this.velocities[idx] + fx * dt) * damping;
      let vy = (this.velocities[idx + 1] + fy * dt) * damping;
      let vz = (this.velocities[idx + 2] + fz * dt) * damping;

      const speedSq = vx * vx + vy * vy + vz * vz;
      if (speedSq > maxSpeedSq) {
        const inv = maxSpeed / Math.sqrt(speedSq);
        vx *= inv;
        vy *= inv;
        vz *= inv;
      }

      x += vx * dt;
      y += vy * dt;
      z += vz * dt;

      const boundSq = x * x + y * y + z * z;
      if (boundSq > 20.25) {
        const invB = 4.5 / Math.sqrt(boundSq);
        x *= invB;
        y *= invB;
        z *= invB;
      }

      this.velocities[idx] = vx;
      this.velocities[idx + 1] = vy;
      this.velocities[idx + 2] = vz;

      this.positions[idx] = x;
      this.positions[idx + 1] = y;
      this.positions[idx + 2] = z;
    }

    return this.positions;
  }

  resetToHomes(): void {
    this.positions.set(this.homes);
    this.velocities.fill(0);
  }
}
