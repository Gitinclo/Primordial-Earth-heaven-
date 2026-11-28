# Architecture Change PR

## ADR / RFC Reference
Link to the accepted ADR in `docs/adr/` or RFC in `docs/rfcs/`.

## Structural Impact
- [ ] Coordinate precision (`DoubleVec3` / RTE)
- [ ] Cube-Sphere Quadtree LOD (`QuadtreeNode` / `TileWorker`)
- [ ] Rendering / Shaders (`PlanetMaterial` / `AtmospherePass`)
- [ ] Voxel Bridge (`SurfaceAnchorFrame` / `VoxelChunkBridge`)

## Invariant Verification
Confirm zero cube-face seams, `<= 5.27 m/px` leaf resolution, and `<= 512` LRU GPU cache cap.
