# GPU Resource Budget & Memory Caps

> **Applies To:** `src/terrain/QuadtreeNode.ts`, `src/voxel/VoxelChunkBridge.ts`, `src/components/PlanetaryViewport.tsx`

## 1. Hard Memory Budgets

| Resource | Hard Limit | Estimated VRAM Footprint | Enforcement Mechanism |
| :--- | :--- | :--- | :--- |
| Resident Quadtree Tiles | `512` tiles (`MAX_ACTIVE_TILES`) | `~128 MB` (`256×256` RGBA + mesh) | Strict LRU eviction + `.dispose()` |
| Active Voxel Chunks | `<= 9` nearby `32³` chunks | `~8–16 MB` face-culled buffers | Sector radius unmount + `.dispose()` |
| Atmospheric & Starfield Meshes | `2` persistent meshes | `< 4 MB` | Singleton lifecycle on viewport mount |
| PMREM Environment Map | `1` prefiltered cubemap | `~6 MB` | Generated once via `RoomEnvironment`, disposed on unmount |
| **Total Client VRAM Target** | **< 256 MB** | Safe for desktop, laptop & mobile GPUs | Verified across orbital-to-ground dives |

## 2. Draw-Call Budget

- **Orbital View:** `6–48` terrain draw calls + `1` atmosphere + `1` starfield (`<= 50` total).
- **Mid-Altitude Flight:** `48–160` terrain draw calls + `1` atmosphere (`<= 165` total).
- **Surface Citadel View:** `60–180` terrain draw calls + `1–9` voxel chunk draw calls + `1` atmosphere (`<= 195` total).

## 3. Leak Prevention Rules

1. Every `THREE.BufferGeometry`, `THREE.Texture`, and `THREE.Material` created dynamically MUST have a paired `.dispose()` path on eviction and React unmount.
2. Never allocate temporary `THREE.Vector3`, `THREE.Matrix4`, or `Float32Array` objects inside `requestAnimationFrame` hot loops—reuse module-scoped scratch buffers.
3. On React component unmount (`PlanetaryViewport.tsx`), terminate all Web Workers (`worker.terminate()`), dispose all quadtree nodes, voxel meshes, PMREM targets, and the `WebGLRenderer`.
