# HUD & Engine Telemetry Specification

> **Category:** Site Reliability & Quality Assurance · **Last Updated:** 2026-11-28  
> **Project:** Primordial BRBGW Planet Engine ($R = 1{,}000{,}000\text{ km}$ | $36{,}000\text{ px/km}^2$ | `⬛🟥🟦🟩⬜`)

## 1. Purpose & Overview

Exact metrics surfaced in `PlanetaryViewport.tsx`: altitude, 64-bit Lat/Lon, active leaves, LRU cache (`X/512`), LOD depth (`X/21`), `px/km²`, `m/px`, active BRBGW band, and voxel block count.

## 2. Operational Standards & Gates

- **Verification Commands:**
  - Type-check: `npm run lint` (`tsc --noEmit`)
  - Planetary math & invariant suite: `npx --yes tsx --test src/core/planetMath.test.ts`
  - Clean production bundle: `npm run build`
- **Engine SLO Guardrails:**
  - Planetary radius invariant: `PLANET_RADIUS_KM = 1_000_000` (`1e9 m`)
  - Surface target resolution: `>= 36,000 px/km²` (`<= 5.27 m/px`, achieved at LOD 21 = `2.93 m/px`)
  - GPU memory ceiling: `MAX_ACTIVE_TILES = 512` strict LRU eviction with immediate `.dispose()`
  - Zero unhandled WebGL/runtime console errors on both GPU and Software WebGL (SwiftShader)

## 3. Execution & Escalation

1. Verify current telemetry via `PlanetaryViewport.tsx` HUD and automated checks before making changes.
2. Document anomalies using `.github/ISSUE_TEMPLATE/incident_report.md` or `postmortem_template.md`.
3. Cross-reference [runbooks.md](runbooks.md), [rollback_procedures.md](rollback_procedures.md), and [slo_sla_sli.md](slo_sla_sli.md) during live incidents.

## References

- [README.md](README.md) — Project overview, setup, and verified CLI commands
- [ARCHITECTURE.md](ARCHITECTURE.md) — Core 64-bit RTE, Quadtree LOD, and Voxel Bridge architecture
- [invariants.md](invariants.md) — Non-negotiable precision and performance invariants
