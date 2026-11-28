# RFC-0002: WebGPU Compute Shader Terrain Tile Synthesis

- **Status:** Draft
- **Author:** Graphics & Rendering Team
- **Created:** 2026-11-28
- **Target Modules:** `src/terrain/TileWorker.ts`, `src/terrain/BrbgwBiomeGenerator.ts`, `src/rendering/PlanetMaterial.ts`

## Summary

Evaluate migrating `256×256` Cube-Sphere tile synthesis from CPU Web Workers (`TileWorker.ts`) to WebGPU WGSL Compute Shaders when WebGPU is available, retaining WebGL2 + Web Workers as the universal fallback.

## Motivation

At rapid orbital dive speeds (`10^9 m` to `50 m` in seconds), dozens of quadtree splits occur concurrently. While ES-module Web Workers keep the main thread smooth, GPU compute dispatch can synthesize `256×256` FBM elevation and BRBGW RGBA maps in under `0.4 ms` directly into GPU storage textures without CPU-to-GPU upload overhead.

## Proposed Architecture

1. **Feature Detection:** Probe `navigator.gpu` at startup; retain WebGL2 + `TileWorker.ts` whenever WebGPU or high-precision storage textures are unavailable.
2. **Deterministic Parity:** Port the exact 3D gradient noise permutation table and BRBGW thresholds from `src/terrain/BrbgwBiomeGenerator.ts` into a WGSL compute kernel.
3. **CPU Elevation Oracle:** Keep lightweight single-point CPU evaluation (`sampleBrbgwAtUnitSphere`) for camera collision, voxel citadel grounding, and physics queries so CPU/GPU heights remain within `±0.01 m`.
4. **Validation Gate:** Run automated visual and numerical parity tests comparing WGSL output buffers against CPU `TileWorker.ts` output across all 6 cube faces and seam edges.

## Open Questions

- Exact float rounding divergence between WGSL `sin`/`fract` noise and IEEE-754 JS math (recommend integer hash-based 3D gradient noise for exact cross-target determinism).
