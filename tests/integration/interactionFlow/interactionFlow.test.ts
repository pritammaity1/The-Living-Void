import { describe, expect, it, vi } from "vitest";

import { InteractionController } from "../../../src/features/interaction/InteractionController";
import { createParticleData } from "../../../src/features/particles/createParticleData";
import { getParticleModeTarget } from "../../../src/features/particles/particleModes";
import { ParticleSimulation } from "../../../src/features/void/simulation/ParticleSimulation";
import { detectWebGLCapabilities } from "../../../src/lib/three/capabilities";
import { evaluateGPUComputeSupport } from "../../../src/lib/three/gpuCapabilities";
import { createMockCanvas } from "../../mocks/webgl";

describe("Interaction & Simulation Integration", () => {
  it("ignores clicks on interactive DOM buttons while triggering world shockwaves on void clicks", () => {
    const onPulse = vi.fn();
    const controller = new InteractionController({ onPulse });

    const button = document.createElement("button");
    document.body.appendChild(button);

    controller.attach(window);

    // Click originating on a button must not trigger a 3D world pulse
    button.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, clientX: 200, clientY: 200 }),
    );
    expect(controller.shockwaves.getActiveEvents().length).toBe(0);
    expect(onPulse).not.toHaveBeenCalled();

    // Pointer down on the void surface triggers a bounded shockwave
    window.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, clientX: 400, clientY: 300 }),
    );
    expect(controller.shockwaves.getActiveEvents().length).toBe(1);
    expect(onPulse).toHaveBeenCalledTimes(1);

    controller.detach();
    button.remove();
  });

  it("steps CPU fallback simulation safely with live interaction forces and mock WebGL capabilities", () => {
    const mockCanvas = createMockCanvas({
      webgl2: true,
      floatTextures: false,
      halfFloatTextures: true,
    });
    const caps = detectWebGLCapabilities(mockCanvas);
    const gpuSupport = evaluateGPUComputeSupport(caps);

    expect(caps.hasWebGL2).toBe(true);
    expect(gpuSupport.supported).toBe(true);
    expect(gpuSupport.precision).toBe("half-float");

    const bundle = createParticleData(300, 77);
    const sim = new ParticleSimulation({
      bundle,
      gpuCompute: { supported: false, precision: "none" },
      allowGpu: false,
      reducedMotion: false,
    });

    const interaction = new InteractionController();
    interaction.shockwaves.trigger([0, 0, 0], 1, performance.now());
    const frameState = interaction.step(0.016, "disturbance");

    const output = sim.step(null, {
      time: 1.2,
      deltaSeconds: 0.016,
      modeTarget: getParticleModeTarget("fracture"),
      pointerWorld: [
        frameState.pointerWorld.x,
        frameState.pointerWorld.y,
        frameState.pointerWorld.z,
      ],
      pointerVelocity: [1.5, -0.5, 0],
      pointerActive: true,
      forceWeights: frameState.forceParams.weights,
      shockwaveOrigin: [0, 0, 0],
      shockwaveProgress: 0.25,
      shockwaveStrength: 1.0,
    });

    expect(output.backend).toBe("cpu");
    for (let i = 0; i < output.positionsArray.length; i += 1) {
      expect(Number.isFinite(output.positionsArray[i])).toBe(true);
    }

    sim.dispose();
  });
});
