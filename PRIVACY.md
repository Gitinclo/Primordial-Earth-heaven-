# Privacy Policy

> **Category:** Privacy & Regulatory Compliance · **Last Updated:** 2026-11-28  
> **Project:** Primordial BRBGW Planet Engine ($R = 1{,}000{,}000\text{ km}$ | $36{,}000\text{ px/km}^2$ | `⬛🟥🟦🟩⬜`)

## 1. Purpose & Overview

Plain-language summary of what data the client processes locally (zero personal data required for single-player planetary exploration) and optional online telemetry.

## 2. Scope & Controls

- **Applies To:** The Primordial BRBGW Planet Engine web client (`src/`), Web Worker tile pipeline (`src/terrain/TileWorker.ts`), build toolchain (`vite.config.ts`), and any connected sync/persistence services.
- **Baseline Guarantees:**
  1. Never commit credentials, private keys, or live `.env` files to source control (template keys live strictly in `.env.example`).
  2. Validate and sanitize all untrusted inputs across UI, Worker messages, and future backend `VoxelDeltaMutation` endpoints.
  3. Enforce strict least-privilege authorization and immutable audit logging on administrative and multiplayer state changes.

## 3. Review & Escalation

- Reviewed on every major release and dependency audit cycle.
- Security concerns follow [SECURITY.md](SECURITY.md) and [VULNERABILITY_DISCLOSURE.md](VULNERABILITY_DISCLOSURE.md).
- Policy exceptions require documented sign-off via [WAIVER.md](WAIVER.md).

## References

- [README.md](README.md) — Project overview, setup, and verified CLI commands
- [ARCHITECTURE.md](ARCHITECTURE.md) — Core 64-bit RTE, Quadtree LOD, and Voxel Bridge architecture
- [invariants.md](invariants.md) — Non-negotiable precision and performance invariants
