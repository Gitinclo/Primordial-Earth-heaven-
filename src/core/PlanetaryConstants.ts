/**
 * Canonical Planetary & BRBGW Constants
 * Unified engine integrating:
 * - Primordial-world-Earth-heaven- & Primordial-world-
 * - ShadowRealm-3D-v3.0-Ascendant-
 * - Voxel-Realms-RPG-Open-World-MMORPG-Castle-Warfare & Voxel-Open-World-MMORPG-
 */

export const PLANET_RADIUS_KM = 1_000_000;
export const PLANET_RADIUS_M = 1_000_000_000; // 1e9 meters

export const SURFACE_AREA_KM2 = 4 * Math.PI * PLANET_RADIUS_KM * PLANET_RADIUS_KM; // ~1.256637e13 km²
export const TARGET_PX_PER_KM2 = 36_000;
export const TARGET_PX_PER_KM = Math.sqrt(TARGET_PX_PER_KM2); // ~189.73666 px/km
export const TARGET_METERS_PER_PX = 1000 / TARGET_PX_PER_KM; // ~5.2704628 m/px
export const VIRTUAL_TOTAL_PIXELS = SURFACE_AREA_KM2 * TARGET_PX_PER_KM2; // ~4.52389e17 px

/**
 * Quadtree & Tile Budgets
 * At depth 21 with 256x256 tiles:
 *   arcLength = (PI/2 * 1e9) / 2^21 ≈ 749.01 m
 *   texelSpacing = 749.01 / 256 ≈ 2.9258 m/px <= 5.2705 m/px (>= 116,817 px/km²)
 */
export const TILE_TEXTURE_SIZE = 256;
export const PATCH_GRID_SEGMENTS = 16; // 17x17 interior grid + inward perimeter skirts
export const MAX_QUADTREE_DEPTH = 21;
export const MAX_ACTIVE_TILES = 512; // Strict LRU GPU cache limit
export const MAX_ELEVATION_M = 28_000; // +/- 28 km planetary relief amplitude

export const MIN_CAMERA_ALTITUDE_M = 1.0;
export const MAX_CAMERA_ALTITUDE_M = 2_500_000_000; // 2,500,000 km orbital overview
export const VOXEL_MOUNT_ALTITUDE_M = 2_500; // Mount 32x32x32 voxel chunks below 2.5 km

/** Canonical BRBGW 5-Band Classification IDs (⬛ 🟥 🟦 🟩 ⬜) */
export enum BrbgwBand {
  BLACK = 0, // ⬛ Abyssal / Shadow Void (ShadowRealm-3D-v3.0-Ascendant-)
  RED = 1,   // 🟥 Primordial / Magma / Crimson Heaven (Primordial-world-)
  BLUE = 2,  // 🟦 Astral Ocean / Spirit Sea
  GREEN = 3, // 🟩 Verdant Earth / Voxel Plains (Voxel-Realms Castle Warfare)
  WHITE = 4, // ⬜ Celestial / Aether Peaks (Primordial-world-Earth-heaven-)
}

export interface BrbgwMetadata {
  readonly id: BrbgwBand;
  readonly code: 'B' | 'R' | 'G' | 'W';
  readonly token: '⬛' | '🟥' | '🟦' | '🟩' | '⬜';
  readonly name: string;
  readonly shortName: string;
  readonly hex: string;
  readonly rgb: readonly [number, number, number];
  readonly realmRole: string;
  readonly voxelMaterialName: string;
}

export const BRBGW_PALETTE: Record<BrbgwBand, BrbgwMetadata> = {
  [BrbgwBand.BLACK]: {
    id: BrbgwBand.BLACK,
    code: 'B',
    token: '⬛',
    name: 'Black — Shadow Void',
    shortName: 'Black',
    hex: '#0A0C10',
    rgb: [10, 12, 16],
    realmRole: 'ShadowRealm-3D Ascendant rifts & subterranean abyssal dungeons',
    voxelMaterialName: 'Shadow Obsidian Voidstone',
  },
  [BrbgwBand.RED]: {
    id: BrbgwBand.RED,
    code: 'R',
    token: '🟥',
    name: 'Red — Primordial Magma',
    shortName: 'Red',
    hex: '#DC2626',
    rgb: [220, 38, 38],
    realmRole: 'Primordial-world tectonic fissures, forging altars & siege flashpoints',
    voxelMaterialName: 'Primordial Crimson Basalt',
  },
  [BrbgwBand.BLUE]: {
    id: BrbgwBand.BLUE,
    code: 'B',
    token: '🟦',
    name: 'Blue — Astral Ocean',
    shortName: 'Blue',
    hex: '#2563EB',
    rgb: [37, 99, 235],
    realmRole: 'Planetary ocean basins, naval transit corridors & spirit sea nodes',
    voxelMaterialName: 'Astral Spirit Waterstone',
  },
  [BrbgwBand.GREEN]: {
    id: BrbgwBand.GREEN,
    code: 'G',
    token: '🟩',
    name: 'Green — Verdant Plains',
    shortName: 'Green',
    hex: '#16A34A',
    rgb: [22, 163, 74],
    realmRole: 'Voxel-Realms castle warfare territories, settlements & harvestable plots',
    voxelMaterialName: 'Verdant Voxel Turf & Castle Stone',
  },
  [BrbgwBand.WHITE]: {
    id: BrbgwBand.WHITE,
    code: 'W',
    token: '⬜',
    name: 'White — Celestial Aether',
    shortName: 'White',
    hex: '#F8FAFC',
    rgb: [248, 250, 252],
    realmRole: 'Earth-Heaven ascension gates, polar caps & high-altitude sanctuaries',
    voxelMaterialName: 'Celestial Aether Marble',
  },
};

export const BRBGW_BAND_LIST: readonly BrbgwMetadata[] = [
  BRBGW_PALETTE[BrbgwBand.BLACK],
  BRBGW_PALETTE[BrbgwBand.RED],
  BRBGW_PALETTE[BrbgwBand.BLUE],
  BRBGW_PALETTE[BrbgwBand.GREEN],
  BRBGW_PALETTE[BrbgwBand.WHITE],
];
