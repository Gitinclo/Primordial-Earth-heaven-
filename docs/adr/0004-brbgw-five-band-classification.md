# 4. Canonical BRBGW Five-Band Planetary Classification

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Worldbuilding, Rendering & Core Simulation Teams
- **Affected Modules:** `src/core/PlanetaryConstants.ts`, `src/terrain/BrbgwBiomeGenerator.ts`, `src/rendering/PlanetMaterial.ts`, `src/voxel/VoxelChunkBridge.ts`

## Context

The engine unifies five `Gitinclo` realm repositories (*Primordial World Earth–Heaven*, *Primordial World*, *ShadowRealm 3D Ascendant*, *Voxel Realms Castle Warfare*, and *Voxel Open World MMORPG*). CPU biome logic, Web Worker tile textures, GLSL fragment shaders, and 32×32×32 voxel generators all need a single deterministic vocabulary for terrain identity, realm affiliation, and visual readability at both orbital and ground scales.

## Decision

Standardize on the **BRBGW (`⬛ 🟥 🟦 🟩 ⬜`) 5-band classification system**:

| Band | Token | Name | Hex | ID | Sphere Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **B** | `⬛` | Black (Shadow Void) | `#0A0C10` | `0` | Abyssal trenches & ShadowRealm fault rifts (`h < -0.65`) |
| **R** | `🟥` | Red (Primordial Magma) | `#DC2626` | `1` | Tectonic fissures, boss arenas, forging altars & siege flashpoints |
| **B** | `🟦` | Blue (Astral Ocean) | `#2563EB` | `2` | Spirit Sea ocean basins (`-0.65 <= h < 0.0`) & naval/aerial corridors |
| **G** | `🟩` | Green (Verdant Plains) | `#16A34A` | `3` | Continental landmasses & Voxel Realms Castle Warfare plots |
| **W** | `⬜` | White (Celestial Aether) | `#F8FAFC` | `4` | Polar caps, extreme peaks & Earth–Heaven ascension sanctuaries |

All BRBGW sampling evaluates strictly on continuous 3D unit-sphere coordinates `(nx, ny, nz)`—never 2D face UVs—guaranteeing zero visible seams across all 12 cube-face edges and 8 corners.

## Consequences

- **Positive:** Guarantees exact parity between orbital biome maps, local ground textures, voxel citadel materials, and lore classification.
- **Positive:** Enables band-specific material traits (ocean Fresnel specular, magma emissive glow, snow micro-sparkle, void absorption) directly inside `PlanetMaterial.ts`.
- **Trade-off:** Adding new sub-biomes must layer as secondary modifiers inside one of the five canonical BRBGW bands rather than altering the 5-ID wire encoding.
