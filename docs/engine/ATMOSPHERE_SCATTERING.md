# Analytical Rayleigh & Mie Atmosphere Scattering

> **Source Module:** `src/rendering/AtmospherePass.ts`

## 1. Optical Model

`AtmospherePass.ts` renders the planetary atmospheric shell enveloping the $1{,}000{,}000\text{ km}$ world, visually bridging orbital space and the Earth–Heaven sky dome:

- **Rayleigh Scattering:** Wavelength-dependent molecular scatter ($\propto \lambda^{-4}$) producing crisp azure limb glow from orbit and deep celestial blue skies at surface altitude.
- **Mie Scattering:** Anisotropic aerosol forward scatter using the Henyey–Greenstein phase function, producing warm solar halos and golden-crimson twilight bands along the planetary terminator.
- **Exponential Scale Heights:** Separate vertical falloff profiles for Rayleigh density and Mie haze above mean planetary radius $R$.

## 2. Geometry & RTE Positioning

- The atmospheric mesh is an outer spherical shell with radius $R_{\text{atmo}} = R \cdot (1 + \epsilon_{\text{atmo}})$ rendered with `THREE.BackSide`, additive/premultiplied blending, `depthWrite: false`, and logarithmic depth compatibility.
- Each frame, its center is positioned at `DoubleVec3.subtract(planetCenterDouble, cameraPosDouble)` so the atmospheric limb aligns with sub-meter precision to the planetary horizon at both orbital ($2.6 \times 10^9\text{ m}$) and ground ($50\text{ m}$) altitudes.

## 3. Transition Behavior

- **Orbital Regime (`> 100,000 km`):** Crisp blue-white Fresnel limb glow against the deep procedural starfield, intensifying smoothly toward the sunlit side.
- **Mesosphere / Approach (`1,000 km – 100,000 km`):** Horizon aerial perspective deepens, gradually washing distant continents into atmospheric scatter.
- **Surface / Citadel Regime (`< 1,000 km`):** Seamless sky dome above voxel citadels with sunlit clouds/haze tint and smooth horizon blending.
