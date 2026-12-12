import type {
  GPUComputeSupport,
  WebGLCapabilityReport,
} from "../../types/rendering.types";

const MIN_VERTEX_TEXTURE_UNITS_FOR_GPGPU = 1;
const MIN_TEXTURE_SIZE_FOR_GPGPU = 1024;

/**
 * Evaluates whether ping-pong GPU particle simulation can run safely.
 */
export function evaluateGPUComputeSupport(
  report: WebGLCapabilityReport,
): GPUComputeSupport {
  if (!report.hasWebGL) {
    return {
      supported: false,
      precision: "none",
      reason: report.failureReason ?? "WebGL is unavailable.",
    };
  }

  if (report.maxVertexTextureImageUnits < MIN_VERTEX_TEXTURE_UNITS_FOR_GPGPU) {
    return {
      supported: false,
      precision: "none",
      reason: "Vertex shader texture sampling is unsupported.",
    };
  }

  if (report.maxTextureSize < MIN_TEXTURE_SIZE_FOR_GPGPU) {
    return {
      supported: false,
      precision: "none",
      reason: "Maximum texture size is below simulation threshold.",
    };
  }

  if (report.supportsFloatTextures) {
    return {
      supported: true,
      precision: "float",
    };
  }

  if (report.supportsHalfFloatTextures) {
    return {
      supported: true,
      precision: "half-float",
    };
  }

  return {
    supported: false,
    precision: "none",
    reason: "Float and half-float render-target textures are unsupported.",
  };
}
