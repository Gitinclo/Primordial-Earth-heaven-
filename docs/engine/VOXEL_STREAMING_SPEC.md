# Voxel Chunk Streaming & Lifecycle Specification

> **Source Modules:** `src/voxel/VoxelChunkBridge.ts`, `src/voxel/SurfaceAnchorFrame.ts`, `src/components/PlanetaryViewport.tsx`

## 1. Activation Envelope

Voxel chunks do not spawn in orbital view; they stream dynamically as the camera enters surface inspection range:

1. **Dormant (`altitude > 50 km`):** Only the planetary Cube-Sphere Quadtree renders; voxel geometry remains unallocated or hidden.
2. **Pre-Warm (`5 km < altitude <= 50 km`):** The active bookmark's `SurfaceAnchorFrame` is computed at exact terrain elevation $R + \Delta h(\mathbf{N})$, and the `32×32×32` citadel occupancy grid is prepared.
3. **Active (`altitude <= 5 km`):** The face-culled `BufferGeometry` mesh renders in RTE coordinates flush on the planetary tangent plane with full shadow/lighting and interactive voxel mutation support.

## 2. Procedural Citadel Archetypes

Depending on the dominant BRBGW band at the anchor `(nx, ny, nz)`, `VoxelChunkBridge` synthesizes thematic citadel structures:
- **Verdant (`🟩`)**: Stone battlements, corner watchtowers, courtyard keep, and emerald banners (*Voxel Realms Castle Warfare*).
- **Red (`🟥`)**: Obsidian-and-crimson forging bastion with molten central brazier (*Primordial World* flashpoint).
- **Black (`⬛`)**: Jagged ShadowRealm ascendant obelisk fortress over an abyssal rift (*ShadowRealm-3D*).
- **Blue (`🟦`)**: Elevated Astral sea-citadel pier with spirit-ward beacons (*Spirit Sea* relay).
- **White (`⬜`)**: High-spire Celestial Jade sanctuary (*Earth–Heaven* ascension altar).

## 3. Disposal & Sector Switching

When jumping between planetary bookmarks via the HUD dock, `VoxelChunkBridge.dispose()` releases the previous `BufferGeometry` and `Material` before constructing the new sector's TBN frame and citadel mesh.
