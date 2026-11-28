# BRBGW Terrain Shader Pipeline

> **Source Modules:** `src/rendering/PlanetMaterial.ts`, `src/terrain/BrbgwBiomeGenerator.ts`, `src/terrain/TileWorker.ts`

## 1. Data Flow

1. `TileWorker.ts` evaluates `sampleBrbgwAtUnitSphere(nx, ny, nz)` at every texel of a `256×256` tile grid and packs RGBA color + band/roughness metadata into a transferable `Uint8Array`.
2. `QuadtreeNode.ts` uploads the buffer to a `THREE.DataTexture` with linear filtering and `ClampToEdgeWrapping` to eliminate edge bleed.
3. `PlanetMaterial.ts` renders each tile using a custom GLSL `ShaderMaterial` with `logarithmicDepthBuffer` support.

## 2. Fragment Shading Stages

- **Albedo & Band Decoding:** Samples the tile's canonical BRBGW texture (`⬛ #0A0C10`, `🟥 #DC2626`, `🟦 #2563EB`, `🟩 #16A34A`, `⬜ #F8FAFC`) and blends subtle procedural micro-contrast at low altitudes so terrain stays crisp below `10 km`.
- **Solar Illumination:** Evaluates smooth diffuse terminator shading against the normalized sun direction vector, preserving deep ShadowRealm contrast on the night hemisphere while illuminating daylight continents cleanly.
- **Ocean Specular & Fresnel (`🟦`):** Identifies Astral Ocean texels and adds grazing-angle sky Fresnel plus crisp solar glitter highlights.
- **Magma & Qi Emission (`🟥`):** Adds self-illuminating crimson glow on primordial fissure veins visible even across the twilight terminator.
- **Aerial Perspective:** Blends distant horizon terrain smoothly toward atmospheric Rayleigh/Mie scatter color based on view distance and camera altitude.

## 3. Uniform Contract

| Uniform | Type | Description |
| :--- | :--- | :--- |
| `uTileMap` | `sampler2D` | Per-tile `256×256` BRBGW color & biome texture |
| `uSunDir` | `vec3` | Normalized directional solar vector |
| `uCameraDir` | `vec3` | Normalized unit vector from planet center to camera |
| `uAltitudeNorm` | `float` | Normalized camera altitude for micro-detail and haze blending |
| `uTime` | `float` | Elapsed seconds for subtle magma pulse and ocean shimmer |
