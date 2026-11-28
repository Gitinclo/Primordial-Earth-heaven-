import { DoubleVec3 } from './DoubleVec3';
import { PLANET_RADIUS_M, TILE_TEXTURE_SIZE } from './PlanetaryConstants';

export enum CubeFace {
  POS_X = 0,
  NEG_X = 1,
  POS_Y = 2,
  NEG_Y = 3,
  POS_Z = 4,
  NEG_Z = 5,
}

export interface CubeFaceBasis {
  readonly face: CubeFace;
  readonly normal: readonly [number, number, number];
  readonly axisU: readonly [number, number, number];
  readonly axisV: readonly [number, number, number];
}

/**
 * Right-handed face bases where (axisU x axisV === normal),
 * guaranteeing consistent outward CCW triangle winding across all 6 faces.
 */
export const CUBE_FACE_BASES: readonly CubeFaceBasis[] = [
  { face: CubeFace.POS_X, normal: [1, 0, 0], axisU: [0, 0, -1], axisV: [0, 1, 0] },
  { face: CubeFace.NEG_X, normal: [-1, 0, 0], axisU: [0, 0, 1], axisV: [0, 1, 0] },
  { face: CubeFace.POS_Y, normal: [0, 1, 0], axisU: [1, 0, 0], axisV: [0, 0, -1] },
  { face: CubeFace.NEG_Y, normal: [0, -1, 0], axisU: [1, 0, 0], axisV: [0, 0, 1] },
  { face: CubeFace.POS_Z, normal: [0, 0, 1], axisU: [1, 0, 0], axisV: [0, 1, 0] },
  { face: CubeFace.NEG_Z, normal: [0, 0, -1], axisU: [-1, 0, 0], axisV: [0, 1, 0] },
];

/**
 * Spherified Cube projection (Philip Nowell analytical mapping).
 * Reduces corner texel distortion while remaining mathematically identical
 * along all 12 shared cube edges for zero cube-face seams.
 *
 * @param face Cube face index (0..5)
 * @param u Local face coordinate in [-1, 1]
 * @param v Local face coordinate in [-1, 1]
 */
export function cubeFaceUVToUnitSphere(
  face: CubeFace,
  u: number,
  v: number
): DoubleVec3 {
  const b = CUBE_FACE_BASES[face];
  const cx = b.normal[0] + u * b.axisU[0] + v * b.axisV[0];
  const cy = b.normal[1] + u * b.axisU[1] + v * b.axisV[1];
  const cz = b.normal[2] + u * b.axisU[2] + v * b.axisV[2];

  const x2 = cx * cx;
  const y2 = cy * cy;
  const z2 = cz * cz;

  const sx = cx * Math.sqrt(Math.max(0, 1 - y2 * 0.5 - z2 * 0.5 + (y2 * z2) / 3));
  const sy = cy * Math.sqrt(Math.max(0, 1 - z2 * 0.5 - x2 * 0.5 + (z2 * x2) / 3));
  const sz = cz * Math.sqrt(Math.max(0, 1 - x2 * 0.5 - y2 * 0.5 + (x2 * y2) / 3));

  const invLen = 1 / Math.hypot(sx, sy, sz);
  return new DoubleVec3(sx * invLen, sy * invLen, sz * invLen);
}

/**
 * Allocation-free variant writing directly into a [nx, ny, nz] tuple.
 */
export function cubeFaceUVToUnitSphereTuple(
  face: CubeFace,
  u: number,
  v: number,
  out: [number, number, number]
): void {
  const b = CUBE_FACE_BASES[face];
  const cx = b.normal[0] + u * b.axisU[0] + v * b.axisV[0];
  const cy = b.normal[1] + u * b.axisU[1] + v * b.axisV[1];
  const cz = b.normal[2] + u * b.axisU[2] + v * b.axisV[2];

  const x2 = cx * cx;
  const y2 = cy * cy;
  const z2 = cz * cz;

  const sx = cx * Math.sqrt(Math.max(0, 1 - y2 * 0.5 - z2 * 0.5 + (y2 * z2) / 3));
  const sy = cy * Math.sqrt(Math.max(0, 1 - z2 * 0.5 - x2 * 0.5 + (z2 * x2) / 3));
  const sz = cz * Math.sqrt(Math.max(0, 1 - x2 * 0.5 - y2 * 0.5 + (x2 * y2) / 3));

  const invLen = 1 / Math.hypot(sx, sy, sz);
  out[0] = sx * invLen;
  out[1] = sy * invLen;
  out[2] = sz * invLen;
}

export function latLonToUnitSphere(latDeg: number, lonDeg: number): DoubleVec3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const cosLat = Math.cos(lat);
  return new DoubleVec3(
    cosLat * Math.cos(lon),
    Math.sin(lat),
    cosLat * Math.sin(lon)
  );
}

export function unitSphereToLatLon(dir: Readonly<DoubleVec3>): {
  latDeg: number;
  lonDeg: number;
} {
  const clampedY = Math.max(-1, Math.min(1, dir.y));
  const latDeg = (Math.asin(clampedY) * 180) / Math.PI;
  const lonDeg = (Math.atan2(dir.z, dir.x) * 180) / Math.PI;
  return { latDeg, lonDeg };
}

/** Arc width of a quadtree patch at LOD depth `d` on the 1,000,000 km sphere */
export function computePatchArcLengthM(depth: number): number {
  return ((Math.PI * 0.5) * PLANET_RADIUS_M) / Math.pow(2, depth);
}

/** Texel ground spacing in meters/pixel for a tile of `tileSize` at LOD `depth` */
export function computeTexelSpacingM(
  depth: number,
  tileSize = TILE_TEXTURE_SIZE
): number {
  return computePatchArcLengthM(depth) / tileSize;
}

/** Effective surface pixel density in px/km² at LOD `depth` */
export function computePxPerKm2(
  depth: number,
  tileSize = TILE_TEXTURE_SIZE
): number {
  const mPerPx = computeTexelSpacingM(depth, tileSize);
  const pxPerKm = 1000 / mPerPx;
  return pxPerKm * pxPerKm;
}
