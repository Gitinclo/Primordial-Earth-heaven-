# Planetary Math & Precision Reference

> **Source Modules:** `src/core/PlanetaryConstants.ts`, `src/core/DoubleVec3.ts`, `src/core/CubeSphereMath.ts`, `src/core/planetMath.test.ts`

## 1. Fundamental Constants

| Constant | Symbol | Exact Value | Notes |
| :--- | :---: | :--- | :--- |
| Planetary Radius | $R$ | `1_000_000_000 m` (`1_000_000 km`) | Base mean sea-level datum |
| Surface Area | $A = 4\pi R^2$ | `1.2566370614 × 10^13 km²` | Exact spherical surface area |
| Target Pixel Density | $\rho$ | `36_000 px/km²` | Canonical surface density target |
| Linear Resolution | $\sqrt{\rho}$ | `189.7366596 px/km` | `5.27046277 m/px` ground sample distance |
| Virtual Resolution | $A \cdot \rho$ | `4.5238934 × 10^17 px` | Lazily generated via LOD 0..21 |
| Tile Resolution | $T$ | `256 × 256 px` | Per quadtree node `DataTexture` |
| Max Quadtree Depth | $D_{\max}$ | `21` | Achieves `<= 5.27 m/px` at leaf level |

## 2. Spherified Cube Mapping (`CubeSphereMath.ts`)

Mapping a point $(x, y, z) \in [-1, 1]^3$ on a cube face directly onto the unit sphere via naive normalization creates ~3:1 area distortion near cube corners. The engine uses the **Spherified Cube Projection**:

$$
x' = x \sqrt{1 - \frac{y^2}{2} - \frac{z^2}{2} + \frac{y^2 z^2}{3}}
$$

(and cyclic permutations for $y', z'$). This keeps texel aspect ratios uniform across all 6 faces (`+X, -X, +Y, -Y, +Z, -Z`), all 12 edges, and all 8 corners.

## 3. 64-Bit Vector Math (`DoubleVec3.ts`)

JavaScript `number` is IEEE-754 binary64 (53 bits of significand precision). At $R = 10^9\text{ m}$, 1 ULP in binary64 is $2^{-23}\text{ m} \approx 1.19 \times 10^{-7}\text{ m}$ (0.12 micrometers)—more than sufficient for millimeter-accurate voxel placement anywhere on the planet.

## 4. Verification Suite

Run `npx --yes tsx --test src/core/planetMath.test.ts` to verify:
- Radius, area, and `36,000 px/km²` density formulas.
- Unit-length normality across all 6 cube faces and corners.
- 64-bit RTE subtraction accuracy at $10^9\text{ m}$ scale.
- Orthonormal TBN frame right-handedness (`det = +1`) including polar singularities.
- Continuous BRBGW determinism across cube-face seams.
