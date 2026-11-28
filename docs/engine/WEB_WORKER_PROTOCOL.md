# Web Worker Tile Synthesis Protocol

> **Source Modules:** `src/terrain/TileWorker.ts`, `src/terrain/QuadtreeNode.ts`

## 1. Overview

`TileWorker.ts` runs as a dedicated ES-module Web Worker bundled by Vite (`worker.format = 'es'`). It decouples multi-octave 3D BRBGW biome generation and displaced mesh synthesis from the 60 FPS browser UI/render thread.

## 2. Request Message Schema (`Main -> Worker`)

```ts
interface TileBuildRequest {
  id: string;        // Canonical key `${face}_${level}_${x}_${y}`
  face: number;      // Cube face index 0..5
  level: number;     // Quadtree depth 0..21
  x: number;         // Tile X index in [0, 2^level - 1]
  y: number;         // Tile Y index in [0, 2^level - 1]
  gridSegments: number; // Mesh tessellation density
  textureSize: number;  // 256 (256x256 BRBGW pixels)
}
```

## 3. Response Message Schema (`Worker -> Main`)

```ts
interface TileBuildResponse {
  id: string;
  positions: Float32Array;     // Relative to tile anchor (zero-copy transferred)
  normals: Float32Array;       // Unit surface normals (zero-copy transferred)
  uvs: Float32Array;           // [0, 1] tile texture coordinates
  indices: Uint16Array | Uint32Array; // Triangle indices including skirts
  textureData: Uint8Array;     // 256*256*4 RGBA BRBGW texture buffer
  anchorDouble: [number, number, number]; // 64-bit tile center in meters
  boundingRadius: number;      // Conservative frustum culling radius
}
```

## 4. Zero-Copy Transfer & Concurrency Rules

- All typed arrays in `TileBuildResponse` are passed in the `postMessage(msg, transferList)` transfer list so ownership moves instantaneously without memory duplication.
- The main thread tracks `pendingRequests` by `id` and discards responses for nodes that were merged or pruned while in flight.
- Tile vertices are computed relative to `anchorDouble` inside the worker in 64-bit math before casting to `Float32Array`, eliminating local tile vertex jitter even at LOD depth 21.
