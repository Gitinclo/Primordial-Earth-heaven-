# Naval, Aerial & Sub-Orbital Transit Systems

> **Related Docs:** `docs/engine/COORDINATE_SYSTEMS.md`, `docs/engine/CAMERA_AND_CONTROLS.md`, `WORLD_GEOGRAPHY.md`

## 1. Traversing a 1,000,000 km Planet

With a circumference of $2\pi R \approx 6{,}283{,}185\text{ km}$, travel scales cleanly with player cultivation tier and infrastructure investment:

| Mode | Typical Altitude | Speed Regime | Primary BRBGW Domain | Gameplay Role |
| :--- | :--- | :--- | :---: | :--- |
| **Ground Mounts & Siege Trains** | `0 – 50 m` | `15 – 40 m/s` | `🟩` Verdant Plains | Local exploration, caravan escort & siege logistics |
| **Spirit Sea Vessels** | `0 m` (sea datum) | `40 – 180 m/s` | `🟦` Astral Ocean | Bulk cargo shipping, naval piracy & island raids |
| **Flying Swords & Wind Mounts** | `50 m – 15 km` | `200 – 2,500 m/s` | All bands | Fast regional scouting, aerial combat & peak ascent |
| **Sect Star-Arks** | `50 km – 5,000 km` | Sub-orbital ballistic | Upper atmosphere | Multi-player guild war deployment across continents |
| **Astral Teleport Arrays** | Instant | Fixed node-to-node | `⬜` / `🟦` Sanctuaries | High-cost instant transit between linked guild waypoints |

## 2. Great-Circle Navigation

Long-distance naval and aerial routes compute great-circle geodesics directly on the unit sphere (`slerp` between anchor unit vectors), automatically curving along the $1{,}000{,}000\text{ km}$ horizon with accurate 64-bit `DoubleVec3` velocity integration.
