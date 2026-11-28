# Primordial BRBGW Planet Engine

> **Last Updated:** 2026-11-28  
> **Runtime:** Node.js `v22.23.5` · npm `10.9.9`  
> **Core Stack:** React `^19.0.1` · Three.js `^0.187.0` · Vite `^8.3.0` · Tailwind CSS `^4.3.3` · TypeScript `^7.0.2`

A web-native 3D spherical planetary rendering and voxel-streaming engine operating at a **1,000,000 km radius** ($R = 10^9\text{ m}$) with a target virtual resolution of **36,000 px/km²** ($\le 5.27\text{ m/px}$, $\approx 4.5239 \times 10^{17}$ virtual pixels). Unifies the planetary cosmology of *Primordial World (Earth–Heaven)*, *ShadowRealm 3D Ascendant*, and *Voxel Realms MMORPG Castle Warfare* under the canonical 5-band **BRBGW** (`⬛ 🟥 🟦 🟩 ⬜`) classification system.

---

## Project Architecture Map

```text
.
├── .env.example                       # Environment variable template (GEMINI_API_KEY, APP_URL)
├── index.html                         # HTML entry point & typography imports
├── metadata.json                      # Application metadata & capability declarations
├── package.json                       # Dependencies & verified npm scripts
├── tsconfig.json                      # TypeScript compiler configuration (ES2022 + WebWorker)
├── vite.config.ts                     # Vite 8 bundler + ES module Web Worker configuration
├── docs/
│   ├── adr/                           # Architecture Decision Records (0001–0006 + TEMPLATE)
│   ├── engine/                        # Core math, quadtree LOD, shaders, voxels & budgets
│   ├── gameplay/                      # Castle Warfare, ShadowRealm, Atlas, Bosses & Transit
│   └── rfcs/                          # Technical RFCs (0001–0004 + TEMPLATE)
├── .github/
│   ├── CODE_OF_CONDUCT_ENFORCEMENT.md # Enforcement ladder & appeal process
│   ├── ISSUE_TEMPLATE/                # Bug, feature, balance, lore, incident & release forms
│   └── PULL_REQUEST_TEMPLATE/         # Standard, architecture, breaking, hotfix & lore PR templates
└── src/
    ├── main.tsx                       # React 19 root mount
    ├── App.tsx                        # Top-level viewport container
    ├── index.css                      # Tailwind CSS v4 entry & altitude slider styling
    ├── core/
    │   ├── PlanetaryConstants.ts      # R = 1e6 km, 36,000 px/km², BrbgwBand enum & palette
    │   ├── DoubleVec3.ts              # IEEE-754 64-bit vector math & CPU-to-GPU RTE rebasing
    │   ├── CubeSphereMath.ts          # 6-face spherified cube projection & LOD density math
    │   └── planetMath.test.ts         # Deterministic node:test verification suite
    ├── terrain/
    │   ├── BrbgwBiomeGenerator.ts     # Continuous 3D unit-sphere noise -> BRBGW weights
    │   ├── TileWorker.ts              # Web Worker generating 256x256 BRBGW textures & skirts
    │   └── QuadtreeNode.ts            # View-dependent 21-depth quadtree LOD & 512-tile LRU cache
    ├── rendering/
    │   ├── PlanetMaterial.ts          # Custom GLSL ShaderMaterial with logdepthbuf & BRBGW traits
    │   └── AtmospherePass.ts          # Analytical Rayleigh/Mie Earth–Heaven horizon scattering
    ├── voxel/
    │   ├── SurfaceAnchorFrame.ts      # Right-handed orthonormal spherical TBN surface frame
    │   └── VoxelChunkBridge.ts        # Face-culled 32x32x32 BRBGW citadel & delta mutation hook
    └── components/
        └── PlanetaryViewport.tsx      # WebGL2 canvas, RTE camera loop, telemetry HUD & dock
```

---

## Canonical BRBGW Palette & Realm Classification

| Code | Token | Band Name | Hex | Shader ID | Planetary Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **B** | `⬛` | Black — Shadow Void | `#0A0C10` | `0` | Deepest trenches & ShadowRealm-3D ascendant fault rifts |
| **R** | `🟥` | Red — Primordial Magma | `#DC2626` | `1` | Tectonic fissures, forging altars & Primordial siege flashpoints |
| **B** | `🟦` | Blue — Astral Ocean | `#2563EB` | `2` | Planetary ocean basins & Spirit Sea transit corridors |
| **G** | `🟩` | Green — Verdant Plains | `#16A34A` | `3` | Continental landmasses & Voxel-Realms Castle Warfare plots |
| **W** | `⬜` | White — Celestial Aether | `#F8FAFC` | `4` | Polar caps, extreme peaks & Earth–Heaven ascension sanctuaries |

---

## Tech Stack & Engineering Constraints

- **Rendering:** Three.js `^0.187.0` (WebGL2, `logarithmicDepthBuffer: true`, ACES Filmic tone mapping, `RoomEnvironment` PMREM reflections).
- **UI & Styling:** React `^19.0.1`, Tailwind CSS `^4.3.3` (`@tailwindcss/vite`), `lucide-react` `^0.546.0`.
- **Precision Invariant:** All planetary coordinates, camera origins, and voxel anchors MUST stay in 64-bit `DoubleVec3` and subtract `cameraPosDouble` on CPU before `Float32` upload (RTE rebasing). Never pass raw `10^9 m` world coordinates directly into GPU vertex buffers.
- **Zero-Seam Invariant:** Terrain and BRBGW sampling MUST evaluate strictly on continuous 3D unit-sphere vectors `(nx, ny, nz)` via `src/terrain/BrbgwBiomeGenerator.ts`, never 2D cube-face UVs.
- **GPU Memory Invariant:** `PlanetQuadtreeManager` enforces a strict `MAX_ACTIVE_TILES = 512` LRU cache and immediately calls `.dispose()` on evicted geometries, textures, and materials.
- **Software-WebGL Pacing:** Headless/software WebGL contexts use `afterDraw()` fence-sync pacing and avoid CSS `backdrop-filter` over the active WebGL canvas.

---

## Zero-Friction Setup & CLI Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (http://localhost:3000)
npm run dev

# 3. Type-check (lint)
npm run lint

# 4. Run planetary math & invariant unit tests
npx --yes tsx --test src/core/planetMath.test.ts

# 5. Clean production build
npm run build

# 6. Preview production bundle
npm run preview
```

---

## Environment Variables

| Variable | Required | Description | Example / Dummy Format |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional | Server-side API credential if AI-assisted lore/tooling endpoints are enabled. | `MY_GEMINI_API_KEY` |
| `APP_URL` | Optional | Public origin URL where the deployed application is hosted. | `https://example.run.app` |

---

## Documentation Index

- **Master Index & Core Specs:** [DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md), [BRBGW_SPECIFICATION.md](BRBGW_SPECIFICATION.md), [VOXEL_ENGINE_SPEC.md](VOXEL_ENGINE_SPEC.md), [SHADERS.md](SHADERS.md), [MULTIPLAYER_ARCHITECTURE.md](MULTIPLAYER_ARCHITECTURE.md), [UI_HUD_SPECIFICATION.md](UI_HUD_SPECIFICATION.md)
- **Architecture & Engineering:** [ARCHITECTURE.md](ARCHITECTURE.md), [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md), [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md), [MEMORY_MANAGEMENT.md](MEMORY_MANAGEMENT.md), [CACHING_STRATEGY.md](CACHING_STRATEGY.md), [CONCURRENCY_MODEL.md](CONCURRENCY_MODEL.md)
- **Cosmology & Lore:** [COSMOLOGY.md](COSMOLOGY.md), [WORLD_GEOGRAPHY.md](WORLD_GEOGRAPHY.md), [REALMS_AND_TIERS.md](REALMS_AND_TIERS.md), [Four-Path Cultivation.md](Four-Path%20Cultivation.md), [LORE.md](LORE.md)
- **Security & Compliance:** [SECURITY.md](SECURITY.md), [THREAT_MODEL.md](THREAT_MODEL.md), [ZERO_TRUST_POLICY.md](ZERO_TRUST_POLICY.md), [PRIVACY.md](PRIVACY.md), [LICENSE.md](LICENSE.md)
- **Operations & Reliability:** [runbooks.md](runbooks.md), [slo_sla_sli.md](slo_sla_sli.md), [monitoring.md](monitoring.md), [incident response.md](incident%20response.md), [test_strategy.md](test_strategy.md)
- **Governance & Templates:** [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [docs/adr/0001-record-architecture-decisions.md](docs/adr/0001-record-architecture-decisions.md)
