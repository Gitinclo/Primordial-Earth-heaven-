# Cube-Sphere Quadtree LOD Specification

> **Source Modules:** `src/terrain/QuadtreeNode.ts`, `src/terrain/TileWorker.ts`, `src/core/CubeSphereMath.ts`

## 1. Hierarchy & Addressing

The planetary surface is partitioned into 6 root `QuadtreeNode` instances (`face ∈ 0..5`). Each node subdivides into 4 children `(2x, 2y), (2x+1, 2y), (2x, 2y+1), (2x+1, 2y+1)` at `level + 1` up to `MAX_LOD_DEPTH = 21`.

- **Node Key:** `` `${face}_${level}_${x}_${y}` ``
- **Tile Span at Level $L$:** Arc length $\approx \frac{\pi R}{2 \cdot 2^L}$.
- **Ground Sample Distance at Level 21:** With a `256×256` tile texture, each texel spans $\approx 2.92\text{ m}$–$4.8\text{ m}$, exceeding the `5.27 m/px` (`36,000 px/km²`) density target everywhere on the sphere.

## 2. Split, Merge & Frustum Culling Criteria

Every update frame, `PlanetQuadtreeManager` traverses active nodes using camera altitude and 64-bit RTE coordinates:

1. **Horizon & Frustum Culling:** Nodes completely behind the planetary horizon or outside the camera frustum skip subdivision and are eligible for merge/eviction.
2. **Distance-Prioritized Split Metric:** Compare projected tile chord width against distance to the camera. Closer nodes receive higher scheduling priority in the worker queue so the ground directly beneath the camera sharpens first during rapid orbital dives.
3. **Seamless Handoff:** A parent mesh remains visible until all four child meshes finish Web Worker synthesis and GPU upload, eliminating black holes during refinement.
4. **Edge Skirts:** Each tile appends downward-dropped boundary skirt geometry along all four edges so cracks never appear between adjacent tiles at different LOD depths.

## 3. LRU Cache & Memory Reclamation

- `MAX_ACTIVE_TILES = 512` caps total resident GPU tiles.
- Every rendered tile refreshes its LRU timestamp; evictions occur from least-recently-used non-visible leaves first.
- Evicted tiles immediately invoke `.dispose()` on `BufferGeometry`, `DataTexture`, and `ShaderMaterial` to prevent WebGL2 VRAM leaks.
