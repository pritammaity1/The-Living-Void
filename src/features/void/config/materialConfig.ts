export const MATERIAL_CONFIG = {
  palette: {
    void: "#050509",
    deepSurface: "#17152b",
    energyViolet: "#7863ce",
    lavender: "#b8a9ff",
    signalCyan: "#42c9e8",
    ice: "#d9e6ff",
  },
  nucleus: {
    baseColor: "#04030a",
    emissiveColor: "#7863ce",
    highlightColor: "#b8a9ff",
    cyanAccent: "#42c9e8",
    roughness: 0.36,
    emissiveIntensity: 0.65,
  },
  membrane: {
    baseColor: "#04030a",
    rimColor: "#7863ce",
    cyanHighlight: "#42c9e8",
    iceRim: "#d9e6ff",
    baseOpacity: 0.11,
    fresnelPower: 3.6,
  },
  filaments: {
    primaryColor: "#7863ce",
    secondaryColor: "#42c9e8",
    highlightColor: "#d9e6ff",
    baseOpacity: 0.86,
  },
} as const;
