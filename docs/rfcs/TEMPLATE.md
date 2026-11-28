# RFC-XXXX: Feature or Subsystem Proposal

- **Author(s):** Name / Handle
- **Status:** Draft | In Review | Accepted | Rejected | Implemented
- **Created:** YYYY-MM-DD
- **Target Modules:** `src/core/`, `src/terrain/`, `src/rendering/`, `src/voxel/`

## 1. Summary
Concise 2–3 sentence overview of the proposed change.

## 2. Motivation & Problem Statement
Why is this needed for the 1,000,000 km BRBGW planetary engine or MMORPG simulation?

## 3. Detailed Design
- Mathematical invariants & precision impact (64-bit vs Float32)
- Data schemas / BRBGW band interactions (`⬛🟥🟦🟩⬜`)
- Worker / GPU memory budget impact (must respect `MAX_ACTIVE_TILES = 512`)

## 4. Alternatives Considered
Key trade-offs evaluated and why they were not chosen.

## 5. Rollout, Testing & Backwards Compatibility
- Deterministic test cases in `src/core/*.test.ts`
- Migration path or feature flags required
