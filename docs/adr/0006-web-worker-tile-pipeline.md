# 6. Off-Main-Thread Web Worker Procedural Tile Synthesis

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Performance & Frontend Engineering Team
- **Affected Modules:** `src/terrain/TileWorker.ts`, `src/terrain/QuadtreeNode.ts`, `src/terrain/BrbgwBiomeGenerator.ts`, `vite.config.ts`

## Context

Generating a `256×256` BRBGW biome texture plus displaced vertex/normal geometry with edge skirts requires tens of thousands of multi-octave 3D simplex/FBM noise evaluations per tile. Executing tile synthesis synchronously on the browser main thread causes severe frame drops during rapid orbital descent or bookmark jumps.

## Decision

Offload procedural tile heightmap, normal, skirt geometry, and BRBGW RGBA texture synthesis to **ES-module Web Workers** (`src/terrain/TileWorker.ts`):

1. Configure Vite (`vite.config.ts`) with `worker: { format: 'es' as const }` so TypeScript modules (`BrbgwBiomeGenerator.ts`, `CubeSphereMath.ts`) share identical deterministic math between main thread and workers.
2. Dispatch prioritized tile build requests from `PlanetQuadtreeManager` (`src/terrain/QuadtreeNode.ts`), sorting closer and screen-critical tiles first.
3. Return generated `Float32Array` geometry buffers and `Uint8Array` BRBGW pixel buffers using **Transferable Objects** (`postMessage(payload, [buffers...])`) for zero-copy handoff to WebGL2 `BufferGeometry` and `DataTexture`.
4. Cancel or ignore stale tile responses if the camera has already moved away and evicted the node before completion.

## Consequences

- **Positive:** Maintains responsive camera orbit, zoom, and UI interaction even during aggressive LOD refinement from orbit to ground.
- **Positive:** Guarantees byte-for-byte identical terrain elevation between worker-built terrain tiles and main-thread voxel surface elevation queries.
- **Trade-off:** Introduces asynchronous tile pop-in latency (mitigated by keeping parent LOD meshes visible until all four children finish uploading).
