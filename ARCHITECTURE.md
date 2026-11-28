# System Architecture

> **Last Updated:** 2026-11-28 · Applies to **Primordial BRBGW Planet Engine** ($R = 1{,}000{,}000\text{ km}$, $36{,}000\text{ px/km}^2$).

## 1. High-Level Pipeline

```text
[64-bit Camera State (DoubleVec3)]
        │
        ├──► PlanetQuadtreeManager (src/terrain/QuadtreeNode.ts)
        │         ├── Horizon & Frustum Culling (64-bit RTE)
        │         ├── Distance-Prioritized Web Worker Pool (src/terrain/TileWorker.ts)
        │         │        └── BrbgwBiomeGenerator (3D unit-sphere noise -> ⬛🟥🟦🟩⬜)
        │         ├── Strict 512-Tile LRU GPU Cache (.dispose() on eviction)
        │         └── PlanetMaterial (GLSL logdepthbuf + SRGB/ACES + normal perturbation)
        │
        ├──► AtmospherePass (src/rendering/AtmospherePass.ts)
        │         └── Analytical Rayleigh/Mie scattering using normalized altitude h = alt / R
        │
        └──► VoxelChunkBridge (src/voxel/VoxelChunkBridge.ts)
                  ├── SurfaceAnchorFrame (src/voxel/SurfaceAnchorFrame.ts -> Right-handed TBN)
                  ├── Face-culled 32x32x32 BRBGW Castle Warfare citadel (altitude < 2.5 km)
                  └── VoxelDeltaMutation sync hook (WebSocket / PostgreSQL deltas)
```

## 2. Core Mathematical Guarantees

1. **64-Bit Relative-to-Eye (RTE) Origin Rebasing (`src/core/DoubleVec3.ts`):**
   The Three.js `PerspectiveCamera` remains pinned at `(0, 0, 0)` every frame. Every quadtree patch computes its vertices relative to `patchCenterDouble` in 64-bit IEEE-754 `number` precision, and each frame uploads `mesh.position = patchCenterDouble - cameraPosDouble` after 64-bit subtraction.
2. **Spherified Cube-Sphere Projection (`src/core/CubeSphereMath.ts`):**
   Uses Philip Nowell's analytical spherified-cube mapping across all 6 right-handed cube faces (`axisU × axisV === normal`). Shared cube edges evaluate to bit-for-bit identical unit-sphere coordinates.
3. **21-Depth View-Dependent Quadtree LOD (`src/terrain/QuadtreeNode.ts`):**
   At `MAX_QUADTREE_DEPTH = 21` with `TILE_TEXTURE_SIZE = 256`, leaf arc length is $\approx 749.01\text{ m}$ and texel ground spacing is $\approx 2.93\text{ m/px}$ ($\approx 116{,}817\text{ px/km}^2 \ge 36{,}000\text{ px/km}^2$). Every patch includes inward perimeter geometry skirts to seal LOD transitions.
4. **Surface Anchor & Voxel Bridge (`src/voxel/`):**
   `getSurfaceFrame(lat, lon)` returns an orthonormal right-handed basis `[East, Up, North]` (`det === +1`) so 32×32×32 voxel plots sit flush on the curved planetary surface with zero tilt or jitter.

## 3. Related Documents

- [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md)
- [CONCURRENCY_MODEL.md](CONCURRENCY_MODEL.md)
- [MEMORY_MANAGEMENT.md](MEMORY_MANAGEMENT.md)
- [CACHING_STRATEGY.md](CACHING_STRATEGY.md)
- [docs/adr/0001-record-architecture-decisions.md](docs/adr/0001-record-architecture-decisions.md)
