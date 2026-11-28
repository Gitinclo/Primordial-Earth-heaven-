# 2. Relative-to-Eye (RTE) 64-Bit Origin Rebasing

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Rendering & Planetary Core Team
- **Affected Modules:** `src/core/DoubleVec3.ts`, `src/core/PlanetaryConstants.ts`, `src/terrain/QuadtreeNode.ts`, `src/voxel/VoxelChunkBridge.ts`, `src/components/PlanetaryViewport.tsx`

## Context

The Primordial BRBGW Planet Engine models a spherical planet with radius $R = 1{,}000{,}000\text{ km}$ ($10^9\text{ m}$). Standard WebGL2 vertex buffers and uniform matrices use IEEE-754 32-bit `float` (24 bits of significand precision). At $10^9\text{ m}$ from world origin, 1 ULP in `float32` is approximately $64\text{ m}$, which destroys vertex stability, causes severe triangle snapping, and renders $1\text{ m}$ voxel blocks and $5.27\text{ m/px}$ surface tiles unusable.

## Decision

Adopt **CPU-side 64-bit IEEE-754 Relative-to-Eye (RTE) Origin Rebasing**:

1. All planetary coordinates—camera position, quadtree tile anchors, voxel chunk origins, and surface bookmarks—are stored and updated in 64-bit JavaScript `number` vectors via `DoubleVec3` (`src/core/DoubleVec3.ts`).
2. Before uploading transforms or mesh positions to Three.js/WebGL2, the engine subtracts `cameraPosDouble` on the CPU (`DoubleVec3.subtractToFloat32`), placing the camera at `(0, 0, 0)` in GPU view-translated space.
3. All nearby geometry—including the active `32×32×32` voxel citadel and high-LOD terrain tiles—lands within `[-10000, +10000]` meters of the GPU origin, preserving sub-millimeter `float32` accuracy.
4. Pair RTE rebasing with Three.js `logarithmicDepthBuffer: true` (`src/components/PlanetaryViewport.tsx` & `src/rendering/PlanetMaterial.ts`) so the near plane (`0.25 m`) and planetary horizon (`> 2 × 10^9 m`) render without Z-fighting.

## Consequences

- **Positive:** Eliminates planetary-scale jitter from orbital view ($2.6 \times 10^9\text{ m}$) all the way down to $1\text{ m}$ voxel siege inspection without requiring double-precision GLSL extensions.
- **Positive:** Works uniformly across all WebGL2 GPUs and software rasterizers.
- **Trade-off:** Every dynamic scene object must maintain an authoritative `DoubleVec3` world anchor and update its Three.js `Object3D.position` relative to the camera every frame.
