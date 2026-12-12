import type { WebGLCapabilityReport } from "../../types/rendering.types";

function createFallbackReport(failureReason: string): WebGLCapabilityReport {
  return {
    hasWebGL: false,
    hasWebGL2: false,
    maxTextureSize: 0,
    maxVertexTextureImageUnits: 0,
    supportsFloatTextures: false,
    supportsHalfFloatTextures: false,
    rendererName: "unavailable",
    vendorName: "unavailable",
    failureReason,
  };
}

/**
 * Probes browser WebGL1/WebGL2 and texture capabilities without throwing.
 */
export function detectWebGLCapabilities(
  providedCanvas?: HTMLCanvasElement | null,
): WebGLCapabilityReport {
  if (typeof document === "undefined" && !providedCanvas) {
    return createFallbackReport("Document environment is unavailable.");
  }

  let ownedCanvas: HTMLCanvasElement | null = null;
  let canvas: HTMLCanvasElement | null = providedCanvas ?? null;

  if (!canvas) {
    try {
      canvas = document.createElement("canvas");
      ownedCanvas = canvas;
    } catch {
      return createFallbackReport("Unable to allocate canvas element.");
    }
  }

  const contextAttributes: WebGLContextAttributes = {
    alpha: true,
    antialias: false,
    depth: true,
    stencil: false,
    powerPreference: "high-performance",
  };

  let gl2: WebGL2RenderingContext | null;
  let gl1: WebGLRenderingContext | null = null;

  try {
    gl2 = canvas.getContext(
      "webgl2",
      contextAttributes,
    ) as WebGL2RenderingContext | null;
    if (!gl2) {
      gl1 =
        (canvas.getContext(
          "webgl",
          contextAttributes,
        ) as WebGLRenderingContext | null) ??
        (canvas.getContext(
          "experimental-webgl",
          contextAttributes,
        ) as WebGLRenderingContext | null);
    }
  } catch {
    return createFallbackReport("WebGL context creation threw an exception.");
  }

  const gl = gl2 ?? gl1;
  if (!gl) {
    return createFallbackReport("WebGL is unavailable or disabled.");
  }

  const hasWebGL2 = Boolean(gl2);
  const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? 0);
  const maxVertexTextureImageUnits = Number(
    gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) ?? 0,
  );

  const supportsFloatTextures = hasWebGL2
    ? Boolean(gl.getExtension("EXT_color_buffer_float"))
    : Boolean(gl.getExtension("OES_texture_float")) &&
      Boolean(gl.getExtension("WEBGL_color_buffer_float"));

  const supportsHalfFloatTextures = hasWebGL2
    ? Boolean(
        gl.getExtension("EXT_color_buffer_half_float") ??
          gl.getExtension("EXT_color_buffer_float"),
      )
    : Boolean(gl.getExtension("OES_texture_half_float"));

  let rendererName = "unknown";
  let vendorName = "unknown";

  try {
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    if (debugInfo) {
      rendererName = String(
        gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? "unknown",
      );
      vendorName = String(
        gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) ?? "unknown",
      );
    } else {
      rendererName = String(gl.getParameter(gl.RENDERER) ?? "unknown");
      vendorName = String(gl.getParameter(gl.VENDOR) ?? "unknown");
    }
  } catch {
    // Keep defaults if browser masks renderer info.
  }

  if (ownedCanvas) {
    try {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      // Ignore cleanup failure on synthetic contexts.
    }
  }

  return {
    hasWebGL: true,
    hasWebGL2,
    maxTextureSize,
    maxVertexTextureImageUnits,
    supportsFloatTextures,
    supportsHalfFloatTextures,
    rendererName,
    vendorName,
  };
}
