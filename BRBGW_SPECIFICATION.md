# Canonical BRBGW Palette & Classification Specification

> **Applies To:** `src/core/PlanetaryConstants.ts`, `src/terrain/BrbgwBiomeGenerator.ts`, `src/rendering/PlanetMaterial.ts`, `src/voxel/VoxelChunkBridge.ts`  
> **System Code:** `BRBGW` (`⬛ 🟥 🟦 🟩 ⬜`)

## 1. Overview

The **BRBGW** system is the single source of truth linking planetary terrain synthesis, GPU shading, voxel citadel materials, and MMORPG realm lore across the $1{,}000{,}000\text{ km}$ spherical world. Every point on the unit sphere `(nx, ny, nz)` resolves deterministically to continuous normalized weights across five bands and a single dominant band ID (`0..4`).

## 2. Canonical Band Table

| ID | Code | Token | Name | Hex | Linear RGB Target | Elevation / Domain Condition | Integrated Realm Role |
| :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| `0` | **B** | `⬛` | Black — Abyssal / Shadow Void | `#0A0C10` | `(0.039, 0.047, 0.063)` | `h < -0.65` or tectonic fault rift | *ShadowRealm-3D* Ascendant zones & subterranean dungeons |
| `1` | **R** | `🟥` | Red — Primordial Magma / Crimson Heaven | `#DC2626` | `(0.863, 0.149, 0.149)` | Active tectonic ridge, core vent, or high-Qi spire | *Primordial World* boss arenas, forging altars & siege flashpoints |
| `2` | **B** | `🟦` | Blue — Astral Ocean / Spirit Sea | `#2563EB` | `(0.145, 0.388, 0.922)` | `-0.65 <= h < 0.0` | Planetary oceans, naval/aerial corridors & water cultivation nodes |
| `3` | **G** | `🟩` | Green — Verdant Earth / Voxel Plains | `#16A34A` | `(0.086, 0.639, 0.290)` | `0.0 <= h < 0.58` (temperate latitudes) | *Voxel Realms* Castle Warfare citadels, guilds & resource basins |
| `4` | **W** | `⬜` | White — Celestial Aether / Heaven Peaks | `#F8FAFC` | `(0.973, 0.980, 0.988)` | `h >= 0.58` or polar latitude caps | *Earth–Heaven* ascension sanctuaries, snow peaks & tribulation altars |

## 3. Sampling & Determinism Rules

1. **Unit-Sphere Input Only:** `sampleBrbgwAtUnitSphere(nx, ny, nz)` must only accept normalized 3D coordinates where $n_x^2 + n_y^2 + n_z^2 = 1$. Face UV coordinates are forbidden as noise inputs.
2. **Weight Normalization:** The five band weights `(b, r, blue, g, w)` must be non-negative and sum to `1.0` within floating-point tolerance (`1e-5`).
3. **Material Shading Response (`PlanetMaterial.ts`):**
   - `⬛` Black: Deep matte absorption with subtle rift rim contrast.
   - `🟥` Red: Pulsing thermal/Qi emissive veins along fracture gradients.
   - `🟦` Blue: Specular sun glints, Fresnel sky reflection, and shoreline foam blending.
   - `🟩` Green: Diffuse organic micro-albedo variation suitable for sunlit citadel contrast.
   - `⬜` White: High-albedo snow/aether diffuse with crisp atmospheric rim scatter.

## 4. Verification

All BRBGW invariants—including palette integrity, unit-sphere determinism, and seam continuity across cube-face boundaries—are tested in `src/core/planetMath.test.ts`.
