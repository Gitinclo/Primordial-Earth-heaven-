# 5. Orthonormal TBN Surface-Aligned 32×32×32 Voxel Chunks

- **Status:** Accepted
- **Date:** 2026-11-28
- **Decision Makers:** Voxel & Gameplay Engineering Team
- **Affected Modules:** `src/voxel/SurfaceAnchorFrame.ts`, `src/voxel/VoxelChunkBridge.ts`, `src/core/DoubleVec3.ts`

## Context

Voxel gameplay (castle warfare citadels, siege breaches, and player-built fortifications) requires axis-aligned cubic blocks ($1\text{ m}^3$ in `32×32×32` chunks), while the underlying world is a curved $1{,}000{,}000\text{ km}$ sphere. Naive world-axis alignment tilts castles sideways everywhere except the North Pole, causing players to slide off floors and walls to cut awkwardly through planetary slopes.

## Decision

Construct a deterministic **Right-Handed Orthonormal TBN (Tangent, Bitangent, Normal) Surface Anchor Frame** (`src/voxel/SurfaceAnchorFrame.ts`) at every voxel sector origin:

1. Compute the local surface up vector $\mathbf{N}$ directly from the normalized spherical anchor direction `(nx, ny, nz)`.
2. Derive stable East tangent $\mathbf{T}$ and North bitangent $\mathbf{B}$ via cross product with world $+Y$ (falling back cleanly to $+X$ near geographic poles where $|\mathbf{N}_y| > 0.999$).
3. Orient each `32×32×32` face-culled voxel mesh using the resulting 3×3 TBN basis matrix while anchoring its base at the exact terrain elevation radius $R + h(\mathbf{N})$.
4. Keep the sector anchor in 64-bit `DoubleVec3` so RTE subtraction places the citadel flush against the local high-LOD quadtree surface with zero float jitter.

## Consequences

- **Positive:** Castles, battlements, keeps, and courtyard floors sit perfectly level with local planetary gravity at any latitude or longitude, including the poles.
- **Positive:** At $R = 10^9\text{ m}$, planetary curvature across a $32\text{ m}$ chunk is $\approx 5 \times 10^{-7}\text{ m}$ (sub-micrometer), making flat local cubic grids indistinguishable from the spherical shell.
- **Trade-off:** Multi-chunk megastructures spanning tens of kilometers require sector-to-sector TBN transition seams or stepped foundation skirts.
