# Castle Warfare Mechanics (*Voxel Realms MMORPG*)

> **Integrated Realm:** `Voxel-Realms-RPG-Open-World-MMORPG-Castle-Warfare`  
> **Primary BRBGW Bands:** `🟩` Verdant Plains, `🟥` Crimson Flashpoints, `⬜` Celestial Citadels

## 1. Core Loop

Castle Warfare anchors player guilds and cultivation sects onto real `32×32×32` TBN-aligned voxel sectors across the $1{,}000{,}000\text{ km}$ planet:

1. **Claim:** Place a Sector Heartstone on an unclaimed Verdant (`🟩`) or border Red (`🟥`) plateau to initialize a `32×32×32` sovereignty chunk.
2. **Fortify:** Construct layered battlements, gatehouses, formation pylons, and inner keeps using BRBGW-aligned voxel materials.
3. **Declare Siege:** Rival sects register a formal Siege Window (preventing offline griefing while enabling scheduled mass warfare).
4. **Breach & Capture:** Attackers destroy outer walls using siege engines and cultivation techniques, then hold the inner Heartstone Altar for the capture timer.

## 2. Siege Phases

- **Preparation Phase (15 min):** Defenders activate Formation Arrays (`FORMATION_ARRAYS.md`); attackers deploy mobile siege camps outside the defensive perimeter.
- **Breach Phase (45 min):** Live voxel destruction streams via `VoxelChunkBridge` deltas; structural integrity collapses unsupported battlements (`docs/rfcs/0003-castle-siege-physics-and-destruction.md`).
- **Resolution Phase:** Surviving structures persist as durable voxel deltas; victorious guilds inherit regional Qi tax rights (`docs/gameplay/GUILD_TERRITORIES_AND_TAXATION.md`).
