import * as THREE from "three";

export interface StudioEnvironmentAssets {
  /** Equirectangular studio panorama texture safe for custom ShaderMaterial uEnvMap lookups. */
  shaderEnvTexture: THREE.DataTexture;
  /** Pre-filtered HDR PMREM environment map for scene.environment and MeshPhysicalMaterial plates. */
  pmremTexture: THREE.Texture | null;
  dispose: () => void;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Generates an equirectangular studio softbox light-strip DataTexture
 * with sharp architectural highlights for liquid-obsidian and glass reflections.
 */
function createStudioEquirectTexture(width = 512, height = 256): THREE.DataTexture {
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const phi = (v - 0.5) * Math.PI; // -pi/2 .. +pi/2
    const dirY = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const theta = (u - 0.5) * Math.PI * 2;
      const dirX = cosPhi * Math.cos(theta);
      const dirZ = cosPhi * Math.sin(theta);

      // Deep dark studio cyclorama base
      let r = 0.012;
      let g = 0.012;
      let b = 0.024;

      // Primary crisp overhead architectural light blade
      const keyTop =
        smoothstep(0.42, 0.72, dirY) *
        (1 - smoothstep(0.78, 0.94, dirY)) *
        smoothstep(-0.35, 0.25, dirX) *
        (1 - smoothstep(0.62, 0.88, dirX));
      r += keyTop * 0.96;
      g += keyTop * 0.95;
      b += keyTop * 1.0;

      // Razor-thin cool white/ice grazing strip on upper-left rim
      const iceBlade =
        smoothstep(-0.1, 0.45, dirY) *
        (1 - smoothstep(0.55, 0.82, dirY)) *
        smoothstep(-0.92, -0.68, dirX) *
        smoothstep(-0.2, 0.5, dirZ);
      r += iceBlade * 0.55;
      g += iceBlade * 0.88;
      b += iceBlade * 1.0;

      // Sharp vertical cyan architectural slit (front-left)
      const cyanSlit =
        Math.exp(-Math.pow((dirX + 0.72) * 5.8, 2)) *
        smoothstep(-0.45, 0.05, dirY) *
        (1 - smoothstep(0.28, 0.65, dirY));
      r += cyanSlit * 0.18;
      g += cyanSlit * 0.82;
      b += cyanSlit * 0.98;

      // Subtle warm-silver edge kick from back-right
      const silverKick =
        Math.exp(-Math.pow((dirX - 0.68) * 5.2, 2)) *
        Math.exp(-Math.pow((dirZ + 0.52) * 3.8, 2)) *
        smoothstep(-0.25, 0.4, dirY);
      r += silverKick * 0.68;
      g += silverKick * 0.66;
      b += silverKick * 0.86;

      // Deep ultraviolet studio floor fill
      const floorViolet =
        smoothstep(-0.25, -0.85, dirY) * (0.28 + 0.16 * Math.sin(theta * 2));
      r += floorViolet * 0.34;
      g += floorViolet * 0.22;
      b += floorViolet * 0.68;

      // Subtle horizon hairline ring for machined bevel readability
      const horizonHairline = Math.exp(-Math.pow(dirY * 18.0, 2)) * 0.22;
      r += horizonHairline * 0.45;
      g += horizonHairline * 0.62;
      b += horizonHairline * 0.95;

      const idx = (y * width + x) * 4;
      data[idx] = Math.round(clamp01(r) * 255);
      data[idx + 1] = Math.round(clamp01(g) * 255);
      data[idx + 2] = Math.round(clamp01(b) * 255);
      data[idx + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    data,
    width,
    height,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Builds both a PMREM HDR studio lighting box for PBR containment plates
 * and an equirectangular reflection texture for the ferrofluid shaders.
 */
export function createStudioEnvironment(
  gl: THREE.WebGLRenderer,
): StudioEnvironmentAssets {
  const shaderEnvTexture = createStudioEquirectTexture(512, 256);

  let pmremTexture: THREE.Texture | null = null;
  let renderTarget: THREE.WebGLRenderTarget | null = null;

  try {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    pmremGenerator.compileEquirectangularShader();

    const studioScene = new THREE.Scene();
    studioScene.background = new THREE.Color("#030308");

    const panelGeo = new THREE.PlaneGeometry(1, 1);

    const keyPanelMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.6, 3.6, 4.1),
      side: THREE.DoubleSide,
    });
    const keyPanel = new THREE.Mesh(panelGeo, keyPanelMat);
    keyPanel.position.set(1.8, 4.8, 2.4);
    keyPanel.scale.set(5.4, 1.35, 1);
    keyPanel.lookAt(0, 0, 0);
    studioScene.add(keyPanel);

    const cyanRimMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.55, 2.45, 3.3),
      side: THREE.DoubleSide,
    });
    const cyanRim = new THREE.Mesh(panelGeo, cyanRimMat);
    cyanRim.position.set(-4.8, 1.1, -1.6);
    cyanRim.scale.set(0.75, 5.2, 1);
    cyanRim.lookAt(0, 0, 0);
    studioScene.add(cyanRim);

    const violetFillMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.4, 0.85, 2.6),
      side: THREE.DoubleSide,
    });
    const violetFill = new THREE.Mesh(panelGeo, violetFillMat);
    violetFill.position.set(3.2, -3.4, -2.5);
    violetFill.scale.set(5.8, 2.2, 1);
    violetFill.lookAt(0, 0, 0);
    studioScene.add(violetFill);

    const iceKickMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 2.6, 3.5),
      side: THREE.DoubleSide,
    });
    const iceKick = new THREE.Mesh(panelGeo, iceKickMat);
    iceKick.position.set(4.5, 1.8, -3.2);
    iceKick.scale.set(0.65, 3.8, 1);
    iceKick.lookAt(0, 0, 0);
    studioScene.add(iceKick);

    renderTarget = pmremGenerator.fromScene(studioScene, 0.032);
    pmremTexture = renderTarget.texture;

    panelGeo.dispose();
    keyPanelMat.dispose();
    cyanRimMat.dispose();
    violetFillMat.dispose();
    iceKickMat.dispose();
    pmremGenerator.dispose();
  } catch {
    // Headless or software WebGL fallback continues using shaderEnvTexture safely.
  }

  return {
    shaderEnvTexture,
    pmremTexture,
    dispose: () => {
      shaderEnvTexture.dispose();
      renderTarget?.dispose();
    },
  };
}
