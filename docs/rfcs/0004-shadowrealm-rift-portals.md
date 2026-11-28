# RFC-0004: ShadowRealm-3D Ascendant Rift Transitions

- **Status:** Proposed
- **Author:** Cosmology & Rendering Team
- **Created:** 2026-11-28
- **Target Modules:** `src/rendering/AtmospherePass.ts`, `src/rendering/PlanetMaterial.ts`, `src/terrain/BrbgwBiomeGenerator.ts`

## Summary

Specify the visual, geometric, and realm-state transition when players descend into deep **Black (`⬛`) Shadow Void** trenches (`h < -0.65`) to enter *ShadowRealm-3D v3.0 Ascendant* dungeon layers.

## Motivation

The BRBGW classification reserves Band 0 (`#0A0C10`) for abyssal planetary rifts and subterranean Ascendant sanctuaries. Transitioning seamlessly from sunlit Primordial Earth–Heaven orbit into the ShadowRealm requires synchronized atmosphere attenuation, shader palette shifts, and subterranean voxel chunk streaming without hard loading screens.

## Proposed Design

1. **Rift Trigger Envelope:** Detect when camera altitude drops below sea-level datum inside a region where `dominantBand === BrbgwBand.BLACK`.
2. **Atmosphere Crossfade:** Gradually attenuate Rayleigh sky scattering in `AtmospherePass.ts` while boosting abyssal crimson/violet rim fog and fissure emissive contrast in `PlanetMaterial.ts`.
3. **Subterranean Voxel Layering:** Stream negative `chunkLayer` indices (`-1, -2, -3`) anchored to the same `SurfaceAnchorFrame` TBN matrix directly beneath the surface trench.
4. **Ascendant Hazard Modifiers:** Expose realm depth to HUD telemetry and combat rule resolvers for Shadow Qi suppression and Mind Demon resistance checks.
