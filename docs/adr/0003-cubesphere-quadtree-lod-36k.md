# 3. Cube-Sphere Quadtree LOD for 36,000 px/km² Surface Density

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Terrain & Streaming Architecture Team
- **Affected Modules:** `src/core/CubeSphereMath.ts`, `src/core/PlanetaryConstants.ts`, `src/terrain/QuadtreeNode.ts`, `src/terrain/TileWorker.ts`

## Context

A sphere of radius $R = 1{,}000{,}000\text{ km}$ has surface area $4\pi R^2 \approx 1.256637 \times 10^{13}\text{ km}^2$. At a target density of $36{,}000\text{ px/km}^2$ ($\approx 189.74\text{ px/km}$, or $\le 5.2705\text{ m/px}$), the planet has $\approx 4.5239 \times 10^{17}$ virtual pixels. Static planetary textures or pre-baked equirectangular heightmaps are mathematically impossible in memory and suffer severe polar distortion.

## Decision

Implement a **6-face Spherified Cube-Sphere Quadtree** with view-dependent subdivision up to **depth 21**:

1. Partition the sphere into 6 root cube faces (`+X, -X, +Y, -Y, +Z, -Z`) mapped onto the unit sphere via `cubeFaceUVToUnitSphere` (`src/core/CubeSphereMath.ts`) to minimize area distortion across poles and equators.
2. Assign each quadtree tile a `256×256` BRBGW procedural texture and a displaced geometric patch with edge skirts to prevent inter-LOD cracks.
3. Subdivide tiles lazily based on camera distance, angular screen-space error, and view-frustum culling (`src/terrain/QuadtreeNode.ts`), descending to `MAX_LOD_DEPTH = 21` where texel resolution meets or exceeds `36,000 px/km²`.
4. Cap GPU memory via a strict **512-tile LRU cache** (`MAX_ACTIVE_TILES = 512`), calling `.dispose()` on geometries, textures, and materials immediately on eviction.

## Consequences

- **Positive:** Achieves seamless orbital-to-ground planetary zooming with bounded VRAM and zero polar pinching.
- **Positive:** Tile identity `(face, level, x, y)` is fully deterministic and cacheable across Web Workers and backend delta services.
- **Trade-off:** Coarse LOD tiles have large planetary sagitta curvature, requiring elevation displacement bounds and distance-prioritized queue scheduling near surface landmarks.
