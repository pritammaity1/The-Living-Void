import { vi } from "vitest";

export interface MockWebGLOptions {
  webgl2?: boolean;
  maxTextureSize?: number;
  maxVertexTextureImageUnits?: number;
  floatTextures?: boolean;
  halfFloatTextures?: boolean;
  rendererName?: string;
}

export function createMockWebGLContext(options: MockWebGLOptions = {}) {
  const {
    maxTextureSize = 4096,
    maxVertexTextureImageUnits = 16,
    floatTextures = true,
    halfFloatTextures = true,
    rendererName = "Mock GTX 1650 Ti",
  } = options;

  const loseContext = vi.fn();

  return {
    MAX_TEXTURE_SIZE: 0x0d33,
    MAX_VERTEX_TEXTURE_IMAGE_UNITS: 0x8b4c,
    RENDERER: 0x1f01,
    VENDOR: 0x1f00,
    getParameter: vi.fn((param: number) => {
      if (param === 0x0d33) return maxTextureSize;
      if (param === 0x8b4c) return maxVertexTextureImageUnits;
      if (param === 0x1f01) return rendererName;
      if (param === 0x1f00) return "Mock Vendor";
      return null;
    }),
    getExtension: vi.fn((name: string) => {
      if (name === "WEBGL_lose_context") {
        return { loseContext };
      }
      if (name === "EXT_color_buffer_float" || name === "OES_texture_float" || name === "WEBGL_color_buffer_float") {
        return floatTextures ? {} : null;
      }
      if (name === "EXT_color_buffer_half_float" || name === "OES_texture_half_float") {
        return halfFloatTextures ? {} : null;
      }
      if (name === "WEBGL_debug_renderer_info") {
        return {
          UNMASKED_RENDERER_WEBGL: 0x9246,
          UNMASKED_VENDOR_WEBGL: 0x9245,
        };
      }
      return null;
    }),
    loseContextSpy: loseContext,
  };
}

export function createMockCanvas(options: MockWebGLOptions = {}): HTMLCanvasElement {
  const ctx = createMockWebGLContext(options);
  const canvas = document.createElement("canvas");
  const webgl2 = options.webgl2 ?? true;

  vi.spyOn(canvas, "getContext").mockImplementation(((contextId: string) => {
    if (contextId === "webgl2") {
      return webgl2 ? (ctx as unknown as WebGL2RenderingContext) : null;
    }
    if (contextId === "webgl" || contextId === "experimental-webgl") {
      return ctx as unknown as WebGLRenderingContext;
    }
    return null;
  }) as typeof canvas.getContext);

  return canvas;
}
