# Voxel Crafting, Harvesting & Construction

> **Integrated Realm:** `Voxel-Open-World-MMORPG-`  
> **Related Modules:** `src/voxel/VoxelChunkBridge.ts`, `ARTIFACT_FORGING.md`, `ALCHEMY_AND_PILLS.md`

## 1. BRBGW Material Taxonomy

Every harvestable terrain block and crafted fortification material maps cleanly to one of the five canonical BRBGW bands:

- **`⬛` Void Stone & Shadow Obsidian:** Harvested from abyssal rifts; high blast absorption and dark rune conductivity.
- **`🟥` Primordial Iron & Magma Core:** Mined along tectonic fissures; required for siege cannons, forging anvils, and reinforced gates.
- **`🟦` Astral Basalt & Spirit Coral:** Gathered along Spirit Sea shelves; channels water/ice Qi formations and naval hull plating.
- **`🟩` Verdant Timber, Granite & Spirit Jade:** Abundant across continental plateaus; backbone of guild halls, farms, and outer fortifications.
- **`⬜` Celestial Marble & Aether Quartz:** Extracted from high peaks and polar sanctuaries; maximum structural span and tribulation ward resonance.

## 2. Blueprint & Construction Flow

1. Players align a build blueprint to the active sector's `SurfaceAnchorFrame` TBN grid (`1 m` snap increments).
2. Resource costs deduct from guild stockpile or cultivator spatial rings.
3. Placements commit through `VoxelChunkBridge` delta mutations and trigger incremental hidden-face culling rebuilds (`< 3 ms`).
