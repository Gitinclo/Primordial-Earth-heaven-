# Procedural Dungeon & Pocket Grotto Generation

> **Related Docs:** `POCKET_REALMS_AND_GROTTOES.md`, `RNG_AND_SEEDING.md`, `docs/gameplay/SHADOWREALM_ASCENDANT_ZONES.md`

## 1. Architecture

Dungeons and ancient cultivation grottoes reuse the exact `32×32×32` voxel chunk mesh pipeline (`VoxelChunkBridge.ts`) but compose deterministic multi-chunk graphs seeded by `(worldSeed, sectorKey, grottoEpoch)`:

- **Entrance Portal:** Anchored to a real planetary surface coordinate (commonly `⬛` ShadowRealm trenches, `🟥` Magma caverns, or `⬜` Celestial glacier fissures).
- **Room Graph Synthesis:** Seeded BSP / Wave-Function-Collapse layout generating entrance halls, trap corridors, alchemy vaults, and a central Guardian Chamber.
- **Voxel Destructibility Rules:** Dungeon walls carry heightened Spirit Ward durability to prevent sequence-breaking tunnel cheese while keeping secret brittle walls breachable with appropriate siege/cultivation skills.

## 2. Tier Scaling

Dungeon difficulty, trap lethality, and loot drop tables scale with both **depth layer** (`chunkLayer -1..-8`) and the **dominant BRBGW band** of the surface entrance.
