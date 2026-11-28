# Caching Strategy & 512-Tile LRU Policy

> **Category:** Engineering & Runtime Operations · **Last Updated:** 2026-11-28  
> **Project:** Primordial BRBGW Planet Engine ($R = 1{,}000{,}000\text{ km}$ | $36{,}000\text{ px/km}^2$ | `⬛🟥🟦🟩⬜`)

## 1. Purpose & Overview

Strict 512-tile LRU GPU cache in `PlanetQuadtreeManager`, parent-fallback rendering during LOD splits, and deterministic eviction calling `.dispose()` on geometries, textures, and materials.

## 2. Technical Alignment

- **Verified Runtime:** Node.js `v22.23.5`, npm `10.9.9`, TypeScript `^7.0.2`, Vite `^8.3.0`, React `^19.0.1`, Three.js `^0.187.0`, Tailwind CSS `^4.3.3`.
- **Key Source Modules:**
  - `src/core/PlanetaryConstants.ts`, `src/core/DoubleVec3.ts`, `src/core/CubeSphereMath.ts`
  - `src/terrain/BrbgwBiomeGenerator.ts`, `src/terrain/TileWorker.ts`, `src/terrain/QuadtreeNode.ts`
  - `src/rendering/PlanetMaterial.ts`, `src/rendering/AtmospherePass.ts`
  - `src/voxel/SurfaceAnchorFrame.ts`, `src/voxel/VoxelChunkBridge.ts`
  - `src/components/PlanetaryViewport.tsx`

## 3. Verification & Maintenance

- Run `npm run lint` and `npx --yes tsx --test src/core/planetMath.test.ts` to confirm mathematical invariants remain intact.
- Run `npm run build` before merging changes affecting this subsystem.
- Keep architectural decisions recorded in `docs/adr/` and cross-referenced in [ARCHITECTURE.md](ARCHITECTURE.md).

## References

- [README.md](README.md) — Project overview, setup, and verified CLI commands
- [ARCHITECTURE.md](ARCHITECTURE.md) — Core 64-bit RTE, Quadtree LOD, and Voxel Bridge architecture
- [invariants.md](invariants.md) — Non-negotiable precision and performance invariants
