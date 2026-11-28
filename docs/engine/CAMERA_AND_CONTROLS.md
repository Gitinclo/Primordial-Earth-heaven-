# Camera Navigation, Controls & Bookmark Teleportation

> **Source Module:** `src/components/PlanetaryViewport.tsx`

## 1. Logarithmic Altitude Control

Linear zoom fails across 8 orders of magnitude (`50 m` to `2.6 × 10^9 m`). Camera radial distance $r = R + h_{\text{alt}}$ uses **logarithmic altitude interpolation**:

$$
h_{\text{alt}}(t) = h_{\min} \cdot \left(\frac{h_{\max}}{h_{\min}}\right)^t, \quad t \in [0, 1]
$$

This ensures every mouse-wheel notch or HUD altitude slider step scales distance by a smooth, predictable percentage whether orbiting in deep space or hovering beside a castle wall.

## 2. Input Bindings

- **Left-Drag / Touch Drag:** Spherical orbit around the planet's center (at orbital altitudes) scaling angular sensitivity proportionally to `altitude / R` so dragging near a $32\text{ m}$ citadel moves gracefully in meters rather than thousands of kilometers.
- **Mouse Wheel / Pinch:** Exponential altitude zoom clamped safely above local surface elevation (`minClearance`) to prevent ground clipping.
- **Right-Drag / Pitch Tilt:** Adjusts camera horizon pitch from nadir (top-down map view) to dramatic low-angle citadel vista.
- **Altitude Slider (HUD):** Direct logarithmic scrub across Orbit, Stratosphere, Low Flight, and Ground Voxel scales.
- **Realm Bookmarks (HUD):** Smooth animated camera flight to pre-verified sunlit landmarks across all 5 BRBGW bands (`⬛ Shadow Rift`, `🟥 Crimson Forge`, `🟦 Astral Basin`, `🟩 Verdant Citadel`, `⬜ Celestial Peak`).

## 3. Sunlit Bookmark Guarantee

Bookmark selection verifies positive solar dot product ($\mathbf{N} \cdot \mathbf{L}_{\text{sun}} > 0.25$) so teleporting to any featured realm lands in clear daylight rather than the dark night hemisphere.
