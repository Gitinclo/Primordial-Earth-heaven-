# RFC-0001: WebSocket & PostgreSQL Voxel Delta Synchronization

- **Status:** Proposed
- **Author:** Voxel & Distributed Systems Team
- **Created:** 2026-11-28
- **Target Modules:** `src/voxel/VoxelChunkBridge.ts`, `src/core/PlanetaryConstants.ts`

## Summary

Define the real-time replication and durable persistence protocol for player-authored voxel edits (`32×32×32` chunks) across the $1{,}000{,}000\text{ km}$ spherical planet so castle warfare construction and siege destruction synchronize reliably across MMORPG shards.

## Motivation

Procedural planetary terrain is fully deterministic and requires zero storage. Only **mutations (deltas)**—placed battlements, breached castle gates, excavated trenches, and planted sect banners—need network broadcast and PostgreSQL storage. Storing deltas rather than full chunks keeps planetary storage proportional to active player activity rather than surface area ($1.25 \times 10^{13}\text{ km}^2$).

## Proposed Design

### 1. Sector Addressing
Every voxel sector is uniquely addressed by its canonical Cube-Sphere Quadtree leaf key:
`(face: 0..5, lod: 21, tileX: uint32, tileY: uint32, chunkLayer: int16)`

### 2. Delta Record Schema (PostgreSQL)
- `sector_key` (TEXT / composite PK)
- `voxel_index` (`SMALLINT`, `0..32767` encoding `x + 32*y + 1024*z`)
- `brbgw_band` (`SMALLINT`, `0..4`)
- `material_id` (`SMALLINT`)
- `hp` (`SMALLINT`, siege durability)
- `revision` (`BIGINT`, monotonic per-sector Lamport clock)
- `updated_by` (`UUID`)

### 3. WebSocket Wire Framing
- **Subscribe:** Client sends `SECTOR_SUB(sector_key, last_known_revision)` when entering a voxel activation radius (`< 4 km` altitude).
- **Delta Push:** Server responds with compressed delta batch `SECTOR_DIFF(sector_key, from_rev, to_rev, mutations[])` and streams subsequent live siege mutations.
- **Optimistic Prediction:** `VoxelChunkBridge.ts` applies local edits immediately via `mutateVoxel()` and reconciles against authoritative server revisions on ack/reject.

## Rollout & Compatibility

1. Phase 1: Wire local in-memory delta log behind `VoxelChunkBridge` interface.
2. Phase 2: Add Express/WebSocket relay server with sector pub/sub rooms.
3. Phase 3: Persist compacted delta snapshots to PostgreSQL with periodic WAL checkpointing.
