# UI & Telemetry HUD Specification

> **Source Modules:** `src/components/PlanetaryViewport.tsx`, `src/App.tsx`, `src/index.css`

## 1. Viewport-First Design Principles

The 3D WebGL2 planetary canvas occupies `100vw × 100vh` unobstructed so the $1{,}000{,}000\text{ km}$ sphere, Rayleigh/Mie atmospheric limb, and `32×32×32` voxel citadels remain the visual centerpiece at all times.

## 2. HUD Overlay Anatomy

1. **Top-Left Brand & Precision Telemetry Strip:**
   - Displays planetary radius (`1,000,000 km`), target density (`36,000 px/km²`), active Quadtree LOD (`0..21`), live ground sample distance (`m/px`), geodetic `Lat / Lon`, and 64-bit RTE camera altitude (`km` / `m`).
   - Uses crisp monospaced tabular numerals (`tabular-nums`) for jitter-free updates during orbital dives.
2. **Bottom-Center BRBGW Realm Bookmark Dock:**
   - Compact dark translucent command bar listing the five canonical BRBGW bands (`⬛ 🟥 🟦 🟩 ⬜`) with direct one-click teleport bookmarks to verified sunlit landmarks.
   - Highlights the currently active BRBGW band beneath the camera reticle.
3. **Right-Edge Logarithmic Altitude Scrubber:**
   - Smooth logarithmic slider spanning Orbital Space (`2,600,000 km`) down to Voxel Citadel Ground Inspection (`~65 m`).
4. **Interactive Voxel Controls (Ground Regime):**
   - Surfaces clean, minimal controls for inspecting or mutating the active `32×32×32` citadel when within surface activation altitude.

## 3. Performance & Accessibility Constraints

- Zero heavy CSS `backdrop-filter` blur over the live WebGL2 canvas to prevent software-WebGL compositing bottlenecks.
- All interactive buttons and sliders include keyboard focus indicators and clear contrast ratios against both bright White (`⬜`) peaks and dark space backgrounds.
