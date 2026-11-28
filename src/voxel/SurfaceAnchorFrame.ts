import * as THREE from 'three';
import { latLonToUnitSphere } from '../core/CubeSphereMath';
import { DoubleVec3 } from '../core/DoubleVec3';
import {
  BrbgwBand,
  MAX_QUADTREE_DEPTH,
  PLANET_RADIUS_M,
} from '../core/PlanetaryConstants';
import { sampleBrbgwSphere } from '../terrain/BrbgwBiomeGenerator';

export interface SurfaceAnchorFrame {
  /** Exact 64-bit global planetary anchor in meters */
  originDouble: DoubleVec3;
  /** Local East (+lon) tangent unit vector */
  tangent: THREE.Vector3;
  /** Local Outward surface normal (Up) unit vector */
  normal: THREE.Vector3;
  /** Local North (+lat) bitangent unit vector */
  bitangent: THREE.Vector3;
  /** Resolved canonical BRBGW realm band at this coordinate */
  brbgwBand: BrbgwBand;
  /** Physical terrain elevation in meters relative to R = 1,000,000 km */
  elevationMeters: number;
  latDeg: number;
  lonDeg: number;
  /** Right-handed orthonormal basis aligning (+X=East, +Y=Up, +Z=North) to the curved sphere */
  basisMatrix4: THREE.Matrix4;
}

/**
 * Computes an exact right-handed Tangent-Bitangent-Normal (TBN) planetary surface
 * anchor frame so 32x32x32 voxel chunks and Castle Warfare fortresses mount flush
 * onto the curved 1,000,000 km sphere with zero tilt or floating-point offset.
 */
export function getSurfaceFrame(lat: number, lon: number): SurfaceAnchorFrame {
  const unitDir = latLonToUnitSphere(lat, lon);
  const sample = sampleBrbgwSphere(
    unitDir.x,
    unitDir.y,
    unitDir.z,
    MAX_QUADTREE_DEPTH
  );

  const surfaceRadiusM = PLANET_RADIUS_M + sample.elevationMeters;
  const originDouble = unitDir.scale(surfaceRadiusM);

  const normal = new THREE.Vector3(unitDir.x, unitDir.y, unitDir.z).normalize();

  // Right-handed spherical TBN frame (handling polar singularity safely):
  // East (+lon) = normalize(normal x worldNorth)
  // North (+lat) = normalize(East x normal)
  // det([East, Up, North]) === +1
  const worldNorth =
    Math.abs(normal.y) > 0.999
      ? new THREE.Vector3(1, 0, 0)
      : new THREE.Vector3(0, 1, 0);

  const tangent = new THREE.Vector3().crossVectors(normal, worldNorth).normalize();
  const bitangent = new THREE.Vector3().crossVectors(tangent, normal).normalize();

  const basisMatrix4 = new THREE.Matrix4().makeBasis(tangent, normal, bitangent);

  return {
    originDouble,
    tangent,
    normal,
    bitangent,
    brbgwBand: sample.primaryBand,
    elevationMeters: sample.elevationMeters,
    latDeg: lat,
    lonDeg: lon,
    basisMatrix4,
  };
}
