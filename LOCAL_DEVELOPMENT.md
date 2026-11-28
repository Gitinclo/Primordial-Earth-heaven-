# Local Development Guide

> **Last Updated:** 2026-11-28

## Prerequisites

- **Node.js:** `v22.x` (verified on `v22.23.5`)
- **Package Manager:** `npm` `10.x` (verified on `10.9.9`)
- **Browser:** Chromium, Firefox, or Safari with WebGL2 enabled

## Quickstart

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Launch development server on http://localhost:3000
npm run dev
```

## Verification Commands

| Task | Command | Expected Result |
| :--- | :--- | :--- |
| Type-check | `npm run lint` | Zero TypeScript errors (`tsc --noEmit`) |
| Unit tests | `npx --yes tsx --test src/core/planetMath.test.ts` | 5/5 planetary precision & TBN tests pass |
| Production build | `npm run build` | Clean Vite bundle in `dist/` |
| Clean artifacts | `npm run clean` | Removes `dist/` |

## Interactive Verification Checklist

1. **Orbital View (2,500,000 km):** Confirm seamless 6-face BRBGW sphere (`⬛🟥🟦🟩⬜`) and atmospheric limb glow.
2. **Surface Dive (45 m):** Click any BRBGW realm button and **45 m Voxel Citadel**; verify quadtree reaches LOD 21 (`≤ 2.93 m/px`, `36k+ Met`) and the 32×32×32 voxel citadel mounts flush.
3. **Controls:** Test pointer drag, scroll wheel, `WASD` / Arrow keys, `+`/`-` zoom, `H` control dock toggle, and **Place Siege Block** delta mutation.
