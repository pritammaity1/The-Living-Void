import { useEffect, useMemo } from "react";
import * as THREE from "three";

import { disposeMaterial } from "../../../lib/three/resourceDisposal";
import { MATERIAL_CONFIG } from "../config/materialConfig";

/**
 * Persistent deep-void backdrop dome providing subtle spatial depth behind the organism.
 */
export function BackgroundField() {
  const geometry = useMemo(() => new THREE.SphereGeometry(22, 24, 16), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vLocalDir;
          void main() {
            vLocalDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uVoidColor;
          uniform vec3 uDeepSurface;
          varying vec3 vLocalDir;
          void main() {
            float horizon = smoothstep(-0.65, 0.45, vLocalDir.y);
            float centerFocus = smoothstep(0.95, 0.15, length(vLocalDir.xy));
            vec3 color = mix(uVoidColor, uDeepSurface, horizon * 0.22 + centerFocus * 0.16);
            gl_FragColor = vec4(color, 1.0);
          }
        `,
        uniforms: {
          uVoidColor: { value: new THREE.Color(MATERIAL_CONFIG.palette.void) },
          uDeepSurface: {
            value: new THREE.Color(MATERIAL_CONFIG.palette.deepSurface),
          },
        },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      disposeMaterial(material);
    };
  }, [geometry, material]);

  return (
    <group name="void-background-field">
      <color attach="background" args={[MATERIAL_CONFIG.palette.void]} />
      <fog attach="fog" args={[MATERIAL_CONFIG.palette.void, 7.5, 21]} />
      <mesh geometry={geometry} material={material} renderOrder={-10} />
    </group>
  );
}
