# In-Game Economy & Marketplace Specification

> **Integrated Realms:** *Voxel Realms RPG Open-World MMORPG Castle Warfare*, *Primordial World (Earth–Heaven)*, *ShadowRealm-3D v3.0 Ascendant*  
> **Related Docs:** `QI_ECONOMY.md`, `AUCTION_HOUSE_MECHANICS.md`, `docs/gameplay/ECONOMY_AND_TRADE_ROUTES.md`, `docs/gameplay/GUILD_TERRITORIES_AND_TAXATION.md`

## 1. Currency Hierarchy

1. **Mortal Copper & Silver Coins:** Everyday trade currency for raw timber, rations, mounts, and low-tier repair kits in Verdant (`🟩`) settlements.
2. **Spirit Stones (Low / Mid / High / Peak Grade):** Primary cultivation and marketplace medium used across regional auction houses, sect tithes, and formation upkeep.
3. **Celestial Astral Shards (`⬜`) & Void Cores (`⬛`):** High-liquidity endgame settlement commodities backed by World Boss raids and Ascendant rift extractions.

## 2. Regional vs. Global Marketplace Architecture

Because the planet spans a $1{,}000{,}000\text{ km}$ radius ($1.2566 \times 10^{13}\text{ km}^2$), marketplaces are **physically localized** to Sovereign Province hubs (Cube-Sphere LOD 12 tiles):

- **Order Book Matching:** Each regional hub runs an authoritative price-time priority order book (buy orders, sell listings, and escrow contracts) persisted via relational transactions.
- **Listing & Transaction Fees:** Base `2%` universal sink + `0%–15%` sovereign guild tax (`GUILD_TERRITORIES_AND_TAXATION.md`).
- **Physical Arbitrage:** Price differentials across BRBGW biomes (e.g., surplus `🟥` Primordial Iron in volcanic ridges vs. high demand in `🟩` Castle Warfare fortresses) drive player caravan escorts, Spirit Sea shipping, and Star-Ark trade convoys.

## 3. Escrow, Anti-Manipulation & Security Controls

- **Atomic Settlement:** Currency deduction and item custody transfer execute inside a single serializable database transaction with idempotent trade IDs.
- **Wash-Trading & Exploit Guards:** Automated anomaly telemetry flags rapid circular trades, negative-quantity payloads, and sub-tick duplicate redemptions (`AUDIT_LOGGING.md`, `THREAT_MODEL.md`).
- **Rollback Readiness:** All marketplace ledger mutations append to an immutable audit table enabling deterministic forensic replay (`INCIDENT_FORENSICS.md`).
