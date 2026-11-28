# Master Documentation Index

> **Project:** Primordial BRBGW Planet Engine (`1,000,000 km` Spherical Planet | `36,000 px/km²` | `⬛ 🟥 🟦 🟩 ⬜`)  
> **Total Cataloged Sections:** Core Specs, Architecture Decision Records (`docs/adr/`), Technical RFCs (`docs/rfcs/`), Engine Subsystems (`docs/engine/`), Gameplay & Realms (`docs/gameplay/`), Operations & Reliability, Security & Legal, and GitHub Templates (`.github/`).

---

## 1. Start Here & Canonical Engine Specs

- [README.md](README.md) — High-signal overview, architecture map, versions, setup & verified CLI commands
- [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md) — Local environment setup & dev workflow
- [ARCHITECTURE.md](ARCHITECTURE.md) — System-wide architecture & module boundaries
- [BRBGW_SPECIFICATION.md](BRBGW_SPECIFICATION.md) — Canonical 5-band `⬛ 🟥 🟦 🟩 ⬜` palette & deterministic sampling contract
- [VOXEL_ENGINE_SPEC.md](VOXEL_ENGINE_SPEC.md) — `32×32×32` TBN surface-aligned voxel chunks & mutation hooks
- [SHADERS.md](SHADERS.md) — WebGL2 GLSL conventions, logarithmic depth buffer & Rayleigh/Mie scattering
- [MULTIPLAYER_ARCHITECTURE.md](MULTIPLAYER_ARCHITECTURE.md) — Planetary Cube-Sphere sharding & state persistence
- [WORLD_SEED_REGISTRY.md](WORLD_SEED_REGISTRY.md) — Canonical deterministic seeds & sunlit landmark bookmarks
- [UI_HUD_SPECIFICATION.md](UI_HUD_SPECIFICATION.md) — Telemetry HUD, altitude scrubber & BRBGW dock design

## 2. Engine Subsystem Deep-Dives (`docs/engine/`)

- [docs/engine/PLANETARY_MATH.md](docs/engine/PLANETARY_MATH.md)
- [docs/engine/QUADTREE_LOD_SPEC.md](docs/engine/QUADTREE_LOD_SPEC.md)
- [docs/engine/BRBGW_SHADER_PIPELINE.md](docs/engine/BRBGW_SHADER_PIPELINE.md)
- [docs/engine/ATMOSPHERE_SCATTERING.md](docs/engine/ATMOSPHERE_SCATTERING.md)
- [docs/engine/VOXEL_STREAMING_SPEC.md](docs/engine/VOXEL_STREAMING_SPEC.md)
- [docs/engine/CAMERA_AND_CONTROLS.md](docs/engine/CAMERA_AND_CONTROLS.md)
- [docs/engine/GPU_RESOURCE_BUDGET.md](docs/engine/GPU_RESOURCE_BUDGET.md)
- [docs/engine/WEB_WORKER_PROTOCOL.md](docs/engine/WEB_WORKER_PROTOCOL.md)
- [docs/engine/COORDINATE_SYSTEMS.md](docs/engine/COORDINATE_SYSTEMS.md)
- [docs/engine/PERFORMANCE_PROFILING.md](docs/engine/PERFORMANCE_PROFILING.md)

## 3. Architecture Decision Records (`docs/adr/`)

- [docs/adr/0001-record-architecture-decisions.md](docs/adr/0001-record-architecture-decisions.md)
- [docs/adr/0002-rte-64bit-origin-rebasing.md](docs/adr/0002-rte-64bit-origin-rebasing.md)
- [docs/adr/0003-cubesphere-quadtree-lod-36k.md](docs/adr/0003-cubesphere-quadtree-lod-36k.md)
- [docs/adr/0004-brbgw-five-band-classification.md](docs/adr/0004-brbgw-five-band-classification.md)
- [docs/adr/0005-tbn-surface-aligned-voxel-chunks.md](docs/adr/0005-tbn-surface-aligned-voxel-chunks.md)
- [docs/adr/0006-web-worker-tile-pipeline.md](docs/adr/0006-web-worker-tile-pipeline.md)
- [docs/adr/TEMPLATE.md](docs/adr/TEMPLATE.md)

## 4. Technical RFCs (`docs/rfcs/`)

- [docs/rfcs/0001-websocket-voxel-delta-sync.md](docs/rfcs/0001-websocket-voxel-delta-sync.md)
- [docs/rfcs/0002-webgpu-compute-terrain-tiles.md](docs/rfcs/0002-webgpu-compute-terrain-tiles.md)
- [docs/rfcs/0003-castle-siege-physics-and-destruction.md](docs/rfcs/0003-castle-siege-physics-and-destruction.md)
- [docs/rfcs/0004-shadowrealm-rift-portals.md](docs/rfcs/0004-shadowrealm-rift-portals.md)
- [docs/rfcs/TEMPLATE.md](docs/rfcs/TEMPLATE.md)

## 5. Gameplay, Castle Warfare & Integrated Realms (`docs/gameplay/`)

- [docs/gameplay/CASTLE_WARFARE_MECHANICS.md](docs/gameplay/CASTLE_WARFARE_MECHANICS.md)
- [docs/gameplay/SIEGE_WEAPONS_AND_FORTIFICATIONS.md](docs/gameplay/SIEGE_WEAPONS_AND_FORTIFICATIONS.md)
- [docs/gameplay/SHADOWREALM_ASCENDANT_ZONES.md](docs/gameplay/SHADOWREALM_ASCENDANT_ZONES.md)
- [docs/gameplay/PRIMORDIAL_EARTH_HEAVEN_ATLAS.md](docs/gameplay/PRIMORDIAL_EARTH_HEAVEN_ATLAS.md)
- [docs/gameplay/VOXEL_CRAFTING_AND_BUILDING.md](docs/gameplay/VOXEL_CRAFTING_AND_BUILDING.md)
- [docs/gameplay/WORLD_BOSSES_AND_RAIDS.md](docs/gameplay/WORLD_BOSSES_AND_RAIDS.md)
- [docs/gameplay/GUILD_TERRITORIES_AND_TAXATION.md](docs/gameplay/GUILD_TERRITORIES_AND_TAXATION.md)
- [docs/gameplay/NAVAL_AND_AERIAL_TRANSIT.md](docs/gameplay/NAVAL_AND_AERIAL_TRANSIT.md)
- [docs/gameplay/DUNGEON_GENERATION_SPEC.md](docs/gameplay/DUNGEON_GENERATION_SPEC.md)
- [docs/gameplay/ECONOMY_AND_TRADE_ROUTES.md](docs/gameplay/ECONOMY_AND_TRADE_ROUTES.md)

## 6. Cosmology, Cultivation, Security, Operations & Governance

- **Cultivation & Lore:** [COSMOLOGY.md](COSMOLOGY.md), [Four-Path Cultivation.md](Four-Path%20Cultivation.md), [REALMS_AND_TIERS.md](REALMS_AND_TIERS.md), [TRIBULATION_SYSTEM.md](TRIBULATION_SYSTEM.md), [WORLD_GEOGRAPHY.md](WORLD_GEOGRAPHY.md), [LORE.md](LORE.md)
- **Engineering & Operations:** [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md), [MEMORY_MANAGEMENT.md](MEMORY_MANAGEMENT.md), [CACHING_STRATEGY.md](CACHING_STRATEGY.md), [CONCURRENCY_MODEL.md](CONCURRENCY_MODEL.md), [runbooks.md](runbooks.md), [incident response.md](incident%20response.md), [slo_sla_sli.md](slo_sla_sli.md), [test_strategy.md](test_strategy.md)
- **Security & Compliance:** [SECURITY.md](SECURITY.md), [THREAT_MODEL.md](THREAT_MODEL.md), [ZERO_TRUST_POLICY.md](ZERO_TRUST_POLICY.md), [PRIVACY.md](PRIVACY.md), [LICENSE.md](LICENSE.md)
- **GitHub Templates:** [.github/CODE_OF_CONDUCT_ENFORCEMENT.md](.github/CODE_OF_CONDUCT_ENFORCEMENT.md), [.github/PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md), `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE/`
