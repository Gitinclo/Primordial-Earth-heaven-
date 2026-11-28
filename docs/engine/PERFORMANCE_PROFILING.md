# Performance Profiling & Optimization Playbook

> **Applies To:** `src/components/PlanetaryViewport.tsx`, `src/terrain/QuadtreeNode.ts`, `src/terrain/TileWorker.ts`

## 1. Key Performance Indicators

- **Frame Time:** Target `< 16.6 ms` (60 FPS) on discrete/integrated desktop GPUs; graceful degradation on headless/software WebGL via `afterDraw()` fence pacing.
- **Tile Generation Time:** Target `< 12 ms` per `256×256` tile inside `TileWorker.ts`.
- **Voxel Rebuild Time:** Target `< 3 ms` per `32×32×32` hidden-face culling pass on block mutation.
- **Heap Churn:** Near-zero steady-state GC pauses during smooth camera orbit.

## 2. Profiling Workflow

1. **Chrome DevTools Performance Panel:** Record 5 seconds during an orbital-to-ground dive (`10^9 m -> 80 m`). Inspect main-thread scripting vs. worker threads (`TileWorker.ts`) vs. GPU rasterization.
2. **Three.js Renderer Info:** Inspect `renderer.info.memory` (`geometries`, `textures`) and `renderer.info.render` (`calls`, `triangles`) across bookmark jumps to confirm zero monotonic leak growth.
3. **Quadtree Queue Depth:** Monitor pending worker queue count; ensure distance-prioritized sorting serves foreground tiles first so ground detail never stalls behind horizon tiles.

## 3. Common Bottlenecks & Mitigations

- **Symptom: Stutter when entering new continent.** Check `MAX_CONCURRENT_TILE_BUILDS` and ensure geometry buffers transfer via zero-copy `postMessage` transfer lists.
- **Symptom: High fragment shader cost on HiDPI displays.** Cap `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` and keep atmosphere optical-depth loop iterations bounded.
- **Symptom: Software-WebGL UI freeze.** Ensure no `backdrop-filter: blur(...)` overlays sit over the WebGL canvas and keep render pacing synced.
