# Shaders & WebGL2 Rendering Conventions

> **Applies To:** `src/rendering/PlanetMaterial.ts`, `src/rendering/AtmospherePass.ts`, `src/components/PlanetaryViewport.tsx`

## 1. Renderer Configuration

- **Context:** WebGL2 via Three.js `WebGLRenderer` with `antialias: true`, `logarithmicDepthBuffer: true`, and `powerPreference: 'high-performance'`.
- **Tone Mapping:** `THREE.ACESFilmicToneMapping` calibrated to preserve bright White (`⬜`) celestial peaks and intense Red (`🟥`) magma fissures without clipping.
- **Environment Lighting:** Procedural `RoomEnvironment` processed through `PMREMGenerator` to give Astral Ocean (`🟦`) and metallic voxel citadels physically grounded reflections.

## 2. Logarithmic Depth Buffer Discipline

Because the scene spans from `0.25 m` (near voxel battlements) to `> 2.6 × 10^9 m` (planetary diameter from orbit), every custom `ShaderMaterial` MUST include Three.js logarithmic depth chunks:

- Vertex shader: `#include <common>`, `#include <logdepthbuf_pars_vertex>`, `#include <logdepthbuf_vertex>`.
- Fragment shader: `#include <logdepthbuf_pars_fragment>`, `#include <logdepthbuf_fragment>`.

Omitting these chunks causes severe depth sorting inversions between terrain tiles, voxel citadels, and the atmospheric shell.

## 3. Planetary Surface Shader (`PlanetMaterial.ts`)

- Samples per-tile `256×256` BRBGW `DataTexture` maps synthesized in `TileWorker.ts`.
- Applies sun-direction Lambert + Blinn-Phong / Fresnel lighting computed in camera-relative RTE coordinates.
- Modulates surface roughness and emission by BRBGW band (ocean specular glints, magma fissure glow, subtle procedural micro-detail fade-in at low altitude).
- Blends horizon aerial perspective smoothly into `AtmospherePass.ts` so the limb glows continuously without a hard polygon edge.

## 4. Atmospheric Scattering (`AtmospherePass.ts`)

- Analytical **Rayleigh** (wavelength-dependent blue/violet sky scatter) and **Mie** (forward solar halo and golden twilight limb) phase functions.
- Rendered as a back-face-culled / inverted outer atmospheric shell anchored to the RTE-rebased planetary center.
- Dynamically modulates density from orbital space down through upper troposphere to ground-level sky dome.

## 5. Software-WebGL Compatibility

- Never layer heavy CSS `backdrop-filter` blur over the live WebGL2 canvas.
- Keep fragment shader loop counts fixed and small (`<= 8` optical depth samples) so headless and integrated GPUs maintain smooth frame pacing.
