# RFC-0003: Castle Siege Structural Integrity & Voxel Destruction

- **Status:** Proposed
- **Author:** Voxel Realms Gameplay Team
- **Created:** 2026-11-28
- **Target Modules:** `src/voxel/VoxelChunkBridge.ts`, `src/voxel/SurfaceAnchorFrame.ts`

## Summary

Introduce deterministic structural-support evaluation and siege weapon damage propagation for `32×32×32` BRBGW citadels in *Voxel Realms Castle Warfare*.

## Motivation

Open-world castle sieges require walls, gatehouses, and watchtowers to fracture meaningfully under trebuchet impacts, primordial magma bombardments (`🟥`), and shadow-rift undermining (`⬛`), without leaving floating disconnected stone islands in mid-air.

## Proposed Design

### 1. Material Structural Resistance (BRBGW-Aligned)
- **Verdant Timber / Earth (`🟩`):** Low mass, fast repair, vulnerable to Red Magma fire damage.
- **Astral Basalt / Spirit Ward (`🟦`):** High kinetic resistance, conducts defensive formation arrays.
- **Celestial Jade / White Aether (`⬜`):** Maximum load-bearing span for spires and citadel keeps.
- **Shadow Obsidian (`⬛`):** Absorbs AoE splash, brittle against Celestial resonance strikes.
- **Primordial Forge Iron (`🟥`):** Reinforced gatehouses and siege engine chassis.

### 2. Bounded Breadth-First Support Pass
When a voxel's HP reaches `0`, run a bounded BFS inside the affected `32×32×32` chunk checking connectivity to bedrock (`y === 0`). Disconnected clusters smaller than `64` voxels collapse immediately into debris particles; larger unsupported arches trigger a staged collapse broadcast over the voxel delta channel.

### 3. Performance Budget
Structural checks must execute in `< 1.5 ms` per siege impact and coalesce rapid hits within a single simulation tick (`100 ms`).
