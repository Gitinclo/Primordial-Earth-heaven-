# Voxel Engine & TBN Surface Streaming Specification

> **Applies To:** `src/voxel/SurfaceAnchorFrame.ts`, `src/voxel/VoxelChunkBridge.ts`, `src/core/DoubleVec3.ts`

## 1. Purpose

Bridges the macroscopic $1{,}000{,}000\text{ km}$ spherical Cube-Sphere planet with human-scale (`1 m` block) *Voxel Realms MMORPG Castle Warfare* gameplay. Voxel chunks activate automatically as the camera descends toward a surface landmark or player citadel without loading screens or coordinate resets.

## 2. Chunk Geometry & Coordinates

- **Dimensions:** `32 × 32 × 32` voxels (`32,768` cells per chunk, `1.0 m` voxel pitch).
- **Local Indexing:** `idx = x + (y * 32) + (z * 1024)` where `x, y, z ∈ [0, 31]`.
- **Hidden-Face Culling:** `VoxelChunkBridge.ts` evaluates 6-neighbor occupancy (`±X, ±Y, ±Z`) and emits only exposed faces, typically reducing a full citadel's triangle count by 75–90%.
- **Vertex Attributes:** Position (`Float32`, local chunk meters), face normal, BRBGW color tint, and ambient occlusion weight.

## 3. Orthonormal Surface Anchor (`SurfaceAnchorFrame.ts`)

Each chunk binds to a planetary anchor `(nx, ny, nz)` at exact surface elevation $R_{\text{surface}} = R + \Delta h(nx, ny, nz)$:

- $\mathbf{N} = \text{normalize}(nx, ny, nz)$ (local vertical / anti-gravity axis)
- $\mathbf{T} = \text{normalize}(\text{refUp} \times \mathbf{N})$ (local East)
- $\mathbf{B} = \mathbf{N} \times \mathbf{T}$ (local North)
- The resulting right-handed matrix $[\mathbf{T}, \mathbf{N}, \mathbf{B}]$ guarantees `det = +1` and aligns the citadel floor flush with the planetary tangent plane.

## 4. RTE Origin Rebasing & Seam Protection

- Every frame, `VoxelChunkBridge` computes `relativeOrigin = DoubleVec3.subtract(chunkAnchorDouble, cameraPosDouble)` on the CPU and writes the resulting small-magnitude `Float32` offset to the Three.js group position.
- Foundation skirts extend below `y = 0` so micro-relief slopes never expose floating gaps beneath outer castle walls.

## 5. Mutation & Replication Contract

`VoxelChunkBridge` exposes a clean mutation hook (`setVoxel(x, y, z, band)`) that updates occupancy, marks the chunk dirty, rebuilds the culled `BufferGeometry` in place, and emits structured delta events ready for WebSocket/PostgreSQL synchronization (see `docs/rfcs/0001-websocket-voxel-delta-sync.md`).
