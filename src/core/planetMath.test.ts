import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BrbgwBand,
  MAX_QUADTREE_DEPTH,
  PLANET_RADIUS_KM,
  PLANET_RADIUS_M,
  SURFACE_AREA_KM2,
  TARGET_METERS_PER_PX,
  TARGET_PX_PER_KM2,
  TILE_TEXTURE_SIZE,
  VIRTUAL_TOTAL_PIXELS,
} from './PlanetaryConstants';
import { DoubleVec3 } from './DoubleVec3';
import {
  CUBE_FACE_BASES,
  CubeFace,
  computePxPerKm2,
  computeTexelSpacingM,
  cubeFaceUVToUnitSphere,
  latLonToUnitSphere,
  unitSphereToLatLon,
} from './CubeSphereMath';
import { sampleBrbgwSphere } from '../terrain/BrbgwBiomeGenerator';
import { getSurfaceFrame } from '../voxel/SurfaceAnchorFrame';

test('Planetary scale and 36,000 px/km² density invariants hold', () => {
  assert.equal(PLANET_RADIUS_KM, 1_000_000);
  assert.equal(PLANET_RADIUS_M, 1_000_000_000);
  assert.ok(Math.abs(SURFACE_AREA_KM2 - 1.2566370614e13) < 1e8);
  assert.equal(TARGET_PX_PER_KM2, 36_000);
  assert.ok(Math.abs(TARGET_METERS_PER_PX - 5.2704628) < 1e-5);
  assert.ok(VIRTUAL_TOTAL_PIXELS > 4.52e17 && VIRTUAL_TOTAL_PIXELS < 4.53e17);

  // Leaf nodes at MAX_QUADTREE_DEPTH must achieve <= 5.27 m/px and >= 36,000 px/km²
  const leafSpacingM = computeTexelSpacingM(MAX_QUADTREE_DEPTH, TILE_TEXTURE_SIZE);
  const leafDensity = computePxPerKm2(MAX_QUADTREE_DEPTH, TILE_TEXTURE_SIZE);
  assert.ok(
    leafSpacingM <= TARGET_METERS_PER_PX,
    `Expected leaf spacing <= ${TARGET_METERS_PER_PX}, got ${leafSpacingM}`
  );
  assert.ok(
    leafDensity >= TARGET_PX_PER_KM2,
    `Expected leaf density >= ${TARGET_PX_PER_KM2}, got ${leafDensity}`
  );
});

test('DoubleVec3 RTE 64-bit origin rebasing preserves sub-millimeter precision at 1e9 m', () => {
  const camOrigin = new DoubleVec3(PLANET_RADIUS_M + 45.125, -12_345.5, 987_654.25);
  const voxelPoint = new DoubleVec3(PLANET_RADIUS_M + 45.126, -12_345.5, 987_654.25);

  const rel = voxelPoint.toRelativeFloat32(camOrigin);
  // Raw Float32 subtraction of 1e9 m would quantize to ~64 m; 64-bit RTE retains 1 mm exactly
  assert.ok(Math.abs(rel.x - 0.001) < 1e-6, `Expected 0.001 m, got ${rel.x}`);
  assert.equal(rel.y, 0);
  assert.equal(rel.z, 0);

  const split = camOrigin.toSplitFloat32();
  const reconstructedX = split.high[0] + split.low[0];
  assert.ok(Math.abs(reconstructedX - camOrigin.x) < 1e-3);
});

test('CubeSphereMath bases are right-handed and seamless across shared cube edges', () => {
  // Verify axisU x axisV === normal for all 6 faces
  for (const basis of CUBE_FACE_BASES) {
    const u = DoubleVec3.fromTuple(basis.axisU);
    const v = DoubleVec3.fromTuple(basis.axisV);
    const n = DoubleVec3.fromTuple(basis.normal);
    const cross = u.cross(v);
    assert.ok(cross.distanceTo(n) < 1e-12, `Face ${basis.face} basis is not right-handed`);
  }

  // Shared edge between POS_X (u=-1 -> z=+1) and POS_Z (u=+1 -> x=+1) must match bit-for-bit
  for (const v of [-0.75, 0, 0.5, 1.0]) {
    const pFromPosX = cubeFaceUVToUnitSphere(CubeFace.POS_X, -1, v);
    const pFromPosZ = cubeFaceUVToUnitSphere(CubeFace.POS_Z, 1, v);
    assert.ok(
      pFromPosX.distanceTo(pFromPosZ) < 1e-12,
      `Cube seam mismatch at v=${v}: dist=${pFromPosX.distanceTo(pFromPosZ)}`
    );

    const sX = sampleBrbgwSphere(pFromPosX.x, pFromPosX.y, pFromPosX.z, 12);
    const sZ = sampleBrbgwSphere(pFromPosZ.x, pFromPosZ.y, pFromPosZ.z, 12);
    assert.equal(sX.primaryBand, sZ.primaryBand);
    assert.ok(Math.abs(sX.elevationMeters - sZ.elevationMeters) < 1e-9);
  }

  // Lat/Lon round-trip
  const dir = latLonToUnitSphere(37.7749, -122.4194);
  const back = unitSphereToLatLon(dir);
  assert.ok(Math.abs(back.latDeg - 37.7749) < 1e-9);
  assert.ok(Math.abs(back.lonDeg - -122.4194) < 1e-9);
});

test('BrbgwBiomeGenerator deterministically produces all 5 canonical BRBGW bands', () => {
  const seen = new Set<BrbgwBand>();
  for (let lat = -84; lat <= 84; lat += 6) {
    for (let lon = -174; lon <= 174; lon += 8) {
      const dir = latLonToUnitSphere(lat, lon);
      const s1 = sampleBrbgwSphere(dir.x, dir.y, dir.z, 8);
      const s2 = sampleBrbgwSphere(dir.x, dir.y, dir.z, 8);
      assert.equal(s1.primaryBand, s2.primaryBand);
      assert.equal(s1.elevationMeters, s2.elevationMeters);
      const weightSum = s1.weights.reduce((acc, w) => acc + w, 0);
      assert.ok(Math.abs(weightSum - 1.0) < 1e-6);
      seen.add(s1.primaryBand);
    }
  }
  assert.equal(seen.size, 5, `Expected all 5 BRBGW bands, saw ${Array.from(seen).join(',')}`);
});

test('SurfaceAnchorFrame produces right-handed orthonormal TBN frame flush to 1e9 m sphere', () => {
  for (const [lat, lon] of [
    [0, 0],
    [35.5, 139.7],
    [-62.3, -45.2],
    [89.99, 0],
  ]) {
    const frame = getSurfaceFrame(lat, lon);
    assert.ok(Math.abs(frame.tangent.length() - 1) < 1e-6);
    assert.ok(Math.abs(frame.normal.length() - 1) < 1e-6);
    assert.ok(Math.abs(frame.bitangent.length() - 1) < 1e-6);

    assert.ok(Math.abs(frame.tangent.dot(frame.normal)) < 1e-6);
    assert.ok(Math.abs(frame.normal.dot(frame.bitangent)) < 1e-6);
    assert.ok(Math.abs(frame.tangent.dot(frame.bitangent)) < 1e-6);

    const det = frame.basisMatrix4.determinant();
    assert.ok(Math.abs(det - 1.0) < 1e-5, `Expected det=+1, got ${det}`);

    const expectedRadius = PLANET_RADIUS_M + frame.elevationMeters;
    assert.ok(Math.abs(frame.originDouble.length() - expectedRadius) < 1e-3);
  }
});
