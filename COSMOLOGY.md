# Planetary Cosmology & Earth–Heaven Architecture

> **Category:** Primordial Cosmology & World Lore · **Last Updated:** 2026-11-28  
> **Project:** Primordial BRBGW Planet Engine ($R = 1{,}000{,}000\text{ km}$ | $36{,}000\text{ px/km}^2$ | `⬛🟥🟦🟩⬜`)

## 1. Purpose & Overview

Structure of the 1,000,000 km Primordial World spanning the ShadowRealm Abyssal Trenches (`⬛`), Crimson Magma Core Vents (`🟥`), Astral Spirit Seas (`🟦`), Verdant Mortal Continents (`🟩`), and Celestial Earth–Heaven Peaks (`⬜`).

## 2. Integration with the BRBGW Planetary System (`⬛ 🟥 🟦 🟩 ⬜`)

Every geographic and mechanical element in this specification binds deterministically to the 5-band **BRBGW** classification evaluated on the continuous 3D unit sphere in `src/terrain/BrbgwBiomeGenerator.ts`:

| Band | Token | Primary Hex | Planetary & System Role |
| :--- | :--- | :--- | :--- |
| **Black** | `⬛` | `#0A0C10` | ShadowRealm-3D ascendant rifts, abyssal trenches, void cultivation |
| **Red** | `🟥` | `#DC2626` | Primordial magma fissures, boss arenas, forging altars & siege flashpoints |
| **Blue** | `🟦` | `#2563EB` | Astral ocean basins, naval/aerial corridors & spirit sea nodes |
| **Green** | `🟩` | `#16A34A` | Verdant continents, Voxel-Realms Castle Warfare plots & settlements |
| **White** | `⬜` | `#F8FAFC` | Polar plateaus, Earth–Heaven ascension gates & high-altitude sanctuaries |

## 3. Core Rules & Invariants

- **Deterministic Spatial Anchoring:** Regional events, spawns, and structures resolve from 64-bit spherical coordinates (`src/core/DoubleVec3.ts`) and align flush via `getSurfaceFrame(lat, lon)` (`src/voxel/SurfaceAnchorFrame.ts`).
- **Balance & Counterplay:** All bonuses, penalties, and resource flows respect bounded scaling curves documented in [BALANCE_PHILOSOPHY.md](BALANCE_PHILOSOPHY.md) and [COMBAT_FORMULAS.md](COMBAT_FORMULAS.md).
- **Canon Consistency:** Updates to this document must remain aligned with [COSMOLOGY.md](COSMOLOGY.md), [REALMS_AND_TIERS.md](REALMS_AND_TIERS.md), and [WORLD_GEOGRAPHY.md](WORLD_GEOGRAPHY.md).

## References

- [README.md](README.md) — Project overview, setup, and verified CLI commands
- [ARCHITECTURE.md](ARCHITECTURE.md) — Core 64-bit RTE, Quadtree LOD, and Voxel Bridge architecture
- [invariants.md](invariants.md) — Non-negotiable precision and performance invariants
