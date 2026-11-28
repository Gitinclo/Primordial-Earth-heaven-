# Coordinate Systems & Spatial Conventions

> **Source Modules:** `src/core/DoubleVec3.ts`, `src/core/CubeSphereMath.ts`, `src/voxel/SurfaceAnchorFrame.ts`

## 1. Coordinate Spaces

The engine operates across five strictly defined coordinate frames:

1. **Planetary Geocentric 64-Bit World Space (`DoubleVec3`, meters):**
   - Origin `(0, 0, 0)` at planet center.
   - Right-handed Y-up (`+Y` = North Pole, `-Y` = South Pole, `+X/+Z` equatorial plane).
   - Surface points sit at radius $r = R + h \approx 10^9\text{ m}$.
2. **Unit-Sphere Direction Space (`nx, ny, nz`):**
   - Dimensionless vector on $S^2$ ($\|\mathbf{n}\| = 1$).
   - Exclusive input domain for `BrbgwBiomeGenerator.ts` and latitude/longitude telemetry.
3. **Cube-Face Local UV Space (`face ∈ 0..5, u, v ∈ [-1, 1]`):**
   - Used strictly for quadtree subdivision and tile indexing; always projected through `cubeFaceUVToUnitSphere` before elevation or biome evaluation.
4. **Camera-Relative RTE Space (`Float32`, meters):**
   - Origin `(0, 0, 0)` locked to the camera every frame (`worldDouble - cameraDouble`).
   - Exclusive coordinate space uploaded to WebGL2 / Three.js scene objects.
5. **Voxel Chunk Local TBN Space (`x, y, z ∈ [0, 31]`, meters):**
   - Right-handed tangent basis `[T=East, N=Up, B=North]` anchored flush to the planetary surface via `SurfaceAnchorFrame.ts`.

## 2. Geodetic Latitude & Longitude Conversion

- $\text{lat} = \arcsin(n_y) \in [-90^\circ, +90^\circ]$
- $\text{lon} = \operatorname{atan2}(n_z, n_x) \in [-180^\circ, +180^\circ]$
- Telemetry displays coordinates in decimal degrees alongside altitude in `m` / `km` and local ground sample distance (`m/px`).
