declare module "*.glsl" {
  const shaderSource: string;
  export default shaderSource;
}

declare module "*.vert" {
  const vertexShaderSource: string;
  export default vertexShaderSource;
}

declare module "*.frag" {
  const fragmentShaderSource: string;
  export default fragmentShaderSource;
}

declare module "*.glsl?raw" {
  const shaderSource: string;
  export default shaderSource;
}

declare module "*.vert?raw" {
  const vertexShaderSource: string;
  export default vertexShaderSource;
}

declare module "*.frag?raw" {
  const fragmentShaderSource: string;
  export default fragmentShaderSource;
}
