# Canonical World Seed & Landmark Registry

> **Applies To:** `src/terrain/BrbgwBiomeGenerator.ts`, `src/components/PlanetaryViewport.tsx`, `src/core/PlanetaryConstants.ts`

## 1. Deterministic World Seed Invariant

The Primordial BRBGW Planet Engine derives all continental coastlines, tectonic magma fissures, abyssal ShadowRealm trenches, and Celestial peaks deterministically from the canonical planetary seed. Modifying noise octave frequencies, permutation tables, or BRBGW elevation thresholds constitutes a **world-breaking change** requiring an ADR and migration version bump (see `SCHEMA_EVOLUTION.md`).

## 2. Canonical BRBGW Realm Landmarks

Each featured bookmark in the HUD dock targets a verified sunlit coordinate ($\mathbf{N} \cdot \mathbf{L}_{\text{sun}} > 0.25$) representative of its canonical BRBGW band:

| Bookmark Archetype | BRBGW Band | Dominant Realm Integration | Altitude Target | Voxel Feature |
| :--- | :---: | :--- | :--- | :--- |
| **ShadowRealm Ascendant Rift** | `⬛` Black (`0`) | *ShadowRealm-3D v3.0 Ascendant* | Low trench / surface | Obsidian Ascendant Spire (`32³`) |
| **Crimson Primordial Forge** | `🟥` Red (`1`) | *Primordial World* | Magma ridge | Primordial Forging Bastion (`32³`) |
| **Spirit Sea Astral Basin** | `🟦` Blue (`2`) | *Primordial Earth–Heaven* | Ocean surface | Astral Sea Relay Citadel (`32³`) |
| **Verdant Castle Warfare Keep** | `🟩` Green (`3`) | *Voxel Realms Castle Warfare* | Continental plateau | Fortified Guild Keep (`32³`) |
| **Celestial Heaven Sanctuary** | `⬜` White (`4`) | *Primordial World Earth–Heaven* | High peak / polar | Celestial Ascension Altar (`32³`) |

## 3. Adding New Registered Landmarks

1. Confirm the candidate unit-sphere vector `(nx, ny, nz)` evaluates deterministically to the intended `dominantBand` via `sampleBrbgwAtUnitSphere`.
2. Verify solar illumination angle at default sun direction so the landmark is clearly lit on arrival.
3. Verify local slope gradient so the `32×32×32` `SurfaceAnchorFrame` foundation seats flush without excessive skirt drop.
4. Record the landmark coordinates and narrative description in `WORLD_GEOGRAPHY.md` and `LORE.md`.
