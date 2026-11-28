# Planetary Multiplayer & Sector Sharding Architecture

> **Related Docs:** `NETWORK_TOPOLOGY.md`, `SCALABILITY_MATRIX.md`, `docs/rfcs/0001-websocket-voxel-delta-sync.md`

## 1. The Planetary Scale Challenge

With $1.256637 \times 10^{13}\text{ km}^2$ of playable surface area across the $1{,}000{,}000\text{ km}$ planet, static server-per-zone allocation is impossible. Instead, multiplayer authority follows **demand-driven Cube-Sphere Spatial Sharding**.

## 2. Hierarchical Spatial Authority

- **Orbital Presence Layer (LOD 0–8):** Lightweight interest-management brokers track guild fleets, aerial immortals, and world-boss calamity beacons across continental scales (`> 500 km` visibility).
- **Regional Realm Shards (LOD 9–16):** Stateless simulation workers claim active regions dynamically when player density crosses threshold (`>= 1` player). Empty oceans and wilderness incur zero CPU cost.
- **Siege & Citadel Micro-Shards (LOD 17–21):** High-tick (`20 Hz`) authoritative nodes host active *Voxel Realms Castle Warfare* battles, enforcing combat hitboxes, siege projectile trajectories, and `32×32×32` voxel delta ordering.

## 3. Seamless Boundary Handoff

As a player crosses between two regional shards or descends from orbit into a Castle Warfare micro-shard:
1. Edge proxy pre-subscribes the client to the adjacent `face_level_x_y` sector stream (`500 m` overlap hysteresis).
2. Authoritative entity ownership transfers atomically via monotonic state revision numbers.
3. Client camera and 64-bit `DoubleVec3` trajectory continue uninterrupted with zero loading screens.

## 4. State Persistence Split

- **Procedural Terrain:** Zero database storage (deterministic from seed + unit-sphere math).
- **Voxel Citadel Deltas:** Persisted in PostgreSQL partitioned by `(face, lod21_prefix)` and cached in Redis for hot siege sectors.
- **Cultivator & Guild State:** Strongly consistent relational tables with optimistic concurrency locks on auction house and territory sovereignty transfers.
