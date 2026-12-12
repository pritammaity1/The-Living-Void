# The Living Void

> **An interactive real-time 3D bio-digital environment built with React, Three.js, custom GLSL shaders, and procedural Web Audio.**

**The Living Void** is a continuous single-canvas WebGL experience composed across six scroll-driven chapters. A liquid ferrofluid singularity encased in articulated titanium containment rings responds smoothly to pointer movement, press-and-hold gravitational charging, shockwave impulses, frequency modes, and optional synthesized audio.

---

## Key Features

- **Six-Act Continuous Scroll Architecture** — Seamless camera, lighting, post-processing, and shader transitions across:
  - `01 / Awakening` — Dormant ferrofluid core inside a 3D magnetic dipole flux field
  - `02 / Discovery` — Pointer-reactive particle wake and gravitational surface distortion
  - `03 / The Core` — Open titanium containment plates with live 3D anatomical pins and MRI cross-section scan beam (`Membrane`, `Energy Field`, `Particle Structure`)
  - `04 / Disturbance` — Shockwave deformation, gravitational screen-space lensing ripples, and fracture shards
  - `05 / Convergence` — Four behavioral field modes (`Organic`, `Energy`, `Fracture`, `Spiral`) plus an interactive **Void Lab** (`Turbulence`, `Swirl Velocity`, `Ferro Spikes`, `Freeze/Resume`, and `Capture 4K` PNG export)
  - `06 / Return to Stillness` — Settling mirror basin horizon and reload-free reset
- **Custom GLSL Shaders & Studio HDR IBL** — Procedural noise-displaced ferrofluid nucleus with Fresnel clearcoat & directional magnetic spikes, chromatic-dispersion glass membrane, and a procedural equirectangular/PMREM studio light-strip environment (`createStudioEnvMap`).
- **Off-Thread Worker Geometry & GPU Particle Field** — 6,400-particle multi-family ecosystem (`core`, `membrane`, `orbit`, `interaction`) paired with a background Web Worker (`geometry.workers.ts`) for non-blocking initial startup.
- **Tactile Interaction & Opening Sequence** — Morphing ferrofluid SVG seed loader with a live cursor-reactive magnetic needle lattice, transitioning cleanly into `01 / Awakening`, plus Hold-to-Charge FOV compression, Nova shockwave release, and a magnetic optical cursor reticle.
- **Procedural Web Audio Engine** — Muted-by-default Web Audio synthesizer (`AudioController`) featuring scene-tuned harmonic drones, FFT bass/mid reactivity on the core and header oscilloscope wave toggle, charge pitch ramps, and UI micro-acoustics.
- **Adaptive Quality & Accessibility** — Collapsible top-right `SYS` drawer with `AUTO`, `PERFORMANCE`, and `HIGH QUALITY` tiers, live FPS/WebGL telemetry, full keyboard navigation, and `prefers-reduced-motion` support with a static fallback mode.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI & State | React `19.3`, TypeScript `6.0`, Zustand `5.1`, Anime.js `4.5`, Lucide React |
| 3D & Shaders | Three.js `0.187`, `@react-three/fiber` `9.8`, `@react-three/drei` `10.7`, Custom GLSL + `EffectComposer` |
| Tooling & Build | Vite `8.4`, Tailwind CSS `4.3`, ESLint, Web Workers |
| Testing | Vitest `5.1` (jsdom unit & integration suites), Playwright `1.66` (E2E & visual suites) |

---

## Project Structure

```text
src/
├── app/                     # Root page, providers, and error boundary
├── animation/               # Anime.js scroll-reveal timelines and presets
├── components/
│   ├── layout/              # LoadingScreen (ferrofluid seed + iris), PersistentCanvas, SiteHeader, SceneProgress
│   └── ui/                  # SoundToggle wave capsule, ModeSelector, QualitySelector, VoidCursorReticle, telemetry
├── features/
│   ├── experience/          # Scroll progress controller, scene state machine, 6 editorial section components
│   ├── interaction/         # Pointer velocity/hold tracker, force field solver, shockwave manager
│   ├── particles/           # GPU/CPU particle ecosystem & mode interpolation
│   └── void/                # Three.js scene, studio envMap, camera presets, organism meshes, GLSL shaders, post-processing
├── hooks/                   # Reduced motion, viewport metrics, device quality, visibility hooks
├── lib/                     # Procedural Web Audio synthesizer, Three.js capability & resource disposal utilities
├── state/                   # Zustand stores (experience state, settings, performance telemetry)
├── styles/                  # Design tokens, typography scale, experience layout & HUD styles
└── workers/                 # Dedicated Web Worker for procedural geometry generation
tests/
├── unit/                    # Controller, geometry, particle, and force-field unit tests
├── integration/             # Camera scroll, interaction flow, and scene transition integration tests
├── e2e/                     # Playwright behavioral specs
└── visual/                  # Playwright responsive visual regression specs
```

---

## Getting Started

### Prerequisites
- **Node.js** `20+` and **npm** `10+`

### Installation & Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in a WebGL2-capable browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build optimized production bundle in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run strict TypeScript project-reference checks |
| `npm run lint` | Run ESLint across the repository |
| `npm run test` | Run all Vitest suites (`tests/unit` and `tests/integration`) |
| `npm run test:unit` | Run unit tests |
| `npm run test:integration` | Run integration tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run test:visual` | Run Playwright visual checks |

---

## Notes on Ignored Local Assets

Internal planning documentation (`docs/`), local image fallback assets (`public/images/`), logs (`*.log`), build outputs (`dist/`), and Playwright test artifacts (`test-results/`, `playwright-report/`) are excluded via `.gitignore` to keep version-controlled repositories lightweight. If cloning into a fresh environment without `public/images/fallback/void-poster.webp`, add a local poster image at that path or omit the poster backdrop cleanly.

---

## License

MIT
