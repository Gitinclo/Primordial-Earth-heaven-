/// <reference lib="webworker" />

import {
  CubeFace,
  computePatchArcLengthM,
  cubeFaceUVToUnitSphereTuple,
} from '../core/CubeSphereMath';
import { PLANET_RADIUS_M } from '../core/PlanetaryConstants';
import { sampleBrbgwSphere } from './BrbgwBiomeGenerator';

export interface TileWorkerRequest {
  requestId: number;
  nodeKey: string;
  face: CubeFace;
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  depth: number;
  tileSize: number;
  gridSegments: number;
}

export interface TileWorkerResponse {
  requestId: number;
  nodeKey: string;
  tileSize: number;
  /** RGBA albedo where A encodes canonical BRBGW band ID (bandId * 51) */
  albedoData: Uint8Array;
  /** RGB tangent-space normal perturbation + A normalized elevation */
  normalData: Uint8Array;
  /** Patch-local RTE Float32 positions relative to patchCenterDouble */
  positions: Float32Array;
  /** Outward unit sphere normals */
  normals: Float32Array;
  /** Patch UVs */
  uvs: Float32Array;
  /** Triangle indices (grid + inward perimeter skirts) */
  indices: Uint16Array;
  /** Exact 64-bit double-precision world center of this patch on the 1e9 m sphere */
  patchCenterDouble: [number, number, number];
  /** Bounding sphere radius in meters around patchCenterDouble */
  boundingRadiusM: number;
}

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (event: MessageEvent<TileWorkerRequest>) => {
  const req = event.data;
  const {
    requestId,
    nodeKey,
    face,
    uMin,
    uMax,
    vMin,
    vMax,
    depth,
    tileSize,
    gridSegments,
  } = req;

  const dir: [number, number, number] = [0, 0, 0];

  // 1. Compute 64-bit patch center on sphere for RTE local vertex coordinates
  const uMid = (uMin + uMax) * 0.5;
  const vMid = (vMin + vMax) * 0.5;
  cubeFaceUVToUnitSphereTuple(face, uMid, vMid, dir);
  const centerSample = sampleBrbgwSphere(dir[0], dir[1], dir[2], depth);
  const centerRadius = PLANET_RADIUS_M + centerSample.elevationMeters;
  const patchCenterDouble: [number, number, number] = [
    dir[0] * centerRadius,
    dir[1] * centerRadius,
    dir[2] * centerRadius,
  ];

  // 2. Build patch geometry with inward perimeter skirts (eliminates LOD T-junctions & cube cracks)
  const vertsPerSide = gridSegments + 1;
  const mainVertCount = vertsPerSide * vertsPerSide;
  const skirtVertCount = vertsPerSide * 4;
  const totalVerts = mainVertCount + skirtVertCount;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let maxDistSq = 0;

  for (let j = 0; j < vertsPerSide; j++) {
    const ty = j / gridSegments;
    const v = vMin + (vMax - vMin) * ty;

    for (let i = 0; i < vertsPerSide; i++) {
      const tx = i / gridSegments;
      const u = uMin + (uMax - uMin) * tx;

      cubeFaceUVToUnitSphereTuple(face, u, v, dir);
      const sample = sampleBrbgwSphere(dir[0], dir[1], dir[2], depth);
      const radius = PLANET_RADIUS_M + sample.elevationMeters;

      // Exact 64-bit world coordinate minus 64-bit patch center -> Float32 local offset
      const lx = dir[0] * radius - patchCenterDouble[0];
      const ly = dir[1] * radius - patchCenterDouble[1];
      const lz = dir[2] * radius - patchCenterDouble[2];

      const idx = j * vertsPerSide + i;
      positions[idx * 3] = lx;
      positions[idx * 3 + 1] = ly;
      positions[idx * 3 + 2] = lz;

      normals[idx * 3] = dir[0];
      normals[idx * 3 + 1] = dir[1];
      normals[idx * 3 + 2] = dir[2];

      uvs[idx * 2] = tx;
      uvs[idx * 2 + 1] = ty;

      const d2 = lx * lx + ly * ly + lz * lz;
      if (d2 > maxDistSq) maxDistSq = d2;
    }
  }

  // Generate inward perimeter skirts on all 4 edges
  const patchArcM = computePatchArcLengthM(depth);
  const skirtDepthM = Math.max(4.0, Math.min(patchArcM * 0.04, 1_500_000));

  let skirtCursor = mainVertCount;
  const edgeRingStarts: [number, number, number, number] = [0, 0, 0, 0];

  const writeSkirtEdge = (
    edgeIndex: number,
    getMainIdx: (k: number) => number
  ) => {
    edgeRingStarts[edgeIndex] = skirtCursor;
    for (let k = 0; k < vertsPerSide; k++) {
      const mIdx = getMainIdx(k);
      const nx = normals[mIdx * 3];
      const ny = normals[mIdx * 3 + 1];
      const nz = normals[mIdx * 3 + 2];

      positions[skirtCursor * 3] = positions[mIdx * 3] - nx * skirtDepthM;
      positions[skirtCursor * 3 + 1] = positions[mIdx * 3 + 1] - ny * skirtDepthM;
      positions[skirtCursor * 3 + 2] = positions[mIdx * 3 + 2] - nz * skirtDepthM;

      normals[skirtCursor * 3] = nx;
      normals[skirtCursor * 3 + 1] = ny;
      normals[skirtCursor * 3 + 2] = nz;

      uvs[skirtCursor * 2] = uvs[mIdx * 2];
      uvs[skirtCursor * 2 + 1] = uvs[mIdx * 2 + 1];

      skirtCursor++;
    }
  };

  writeSkirtEdge(0, (k) => k);
  writeSkirtEdge(1, (k) => gridSegments * vertsPerSide + k);
  writeSkirtEdge(2, (k) => k * vertsPerSide);
  writeSkirtEdge(3, (k) => k * vertsPerSide + gridSegments);

  // Build outward CCW triangle indices
  const mainTriCount = gridSegments * gridSegments * 2;
  const skirtTriCount = gridSegments * 4 * 2;
  const indices = new Uint16Array((mainTriCount + skirtTriCount) * 3);
  let ptr = 0;

  for (let j = 0; j < gridSegments; j++) {
    for (let i = 0; i < gridSegments; i++) {
      const a = j * vertsPerSide + i;
      const b = a + 1;
      const c = a + vertsPerSide;
      const d = c + 1;

      indices[ptr++] = a;
      indices[ptr++] = b;
      indices[ptr++] = d;

      indices[ptr++] = a;
      indices[ptr++] = d;
      indices[ptr++] = c;
    }
  }

  const stitchSkirt = (
    skirtStart: number,
    getMainIdx: (k: number) => number,
    flipWinding: boolean
  ) => {
    for (let k = 0; k < gridSegments; k++) {
      const m0 = getMainIdx(k);
      const m1 = getMainIdx(k + 1);
      const s0 = skirtStart + k;
      const s1 = skirtStart + k + 1;

      if (!flipWinding) {
        indices[ptr++] = m0;
        indices[ptr++] = s0;
        indices[ptr++] = s1;
        indices[ptr++] = m0;
        indices[ptr++] = s1;
        indices[ptr++] = m1;
      } else {
        indices[ptr++] = m0;
        indices[ptr++] = s1;
        indices[ptr++] = s0;
        indices[ptr++] = m0;
        indices[ptr++] = m1;
        indices[ptr++] = s1;
      }
    }
  };

  stitchSkirt(edgeRingStarts[0], (k) => k, false);
  stitchSkirt(edgeRingStarts[1], (k) => gridSegments * vertsPerSide + k, true);
  stitchSkirt(edgeRingStarts[2], (k) => k * vertsPerSide, true);
  stitchSkirt(edgeRingStarts[3], (k) => k * vertsPerSide + gridSegments, false);

  // 3. Generate procedural 256x256 BRBGW albedo + normal textures
  const pixelCount = tileSize * tileSize;
  const albedoData = new Uint8Array(pixelCount * 4);
  const normalData = new Uint8Array(pixelCount * 4);
  const heightField = new Float32Array(pixelCount);

  const du = (uMax - uMin) / (tileSize - 1);
  const dv = (vMax - vMin) / (tileSize - 1);

  for (let py = 0; py < tileSize; py++) {
    const v = vMin + py * dv;
    const rowOffset = py * tileSize;

    for (let px = 0; px < tileSize; px++) {
      const u = uMin + px * du;
      cubeFaceUVToUnitSphereTuple(face, u, v, dir);
      const s = sampleBrbgwSphere(dir[0], dir[1], dir[2], depth);

      const pIdx = rowOffset + px;
      heightField[pIdx] = s.elevationNorm;

      const c4 = pIdx * 4;
      albedoData[c4] = s.r;
      albedoData[c4 + 1] = s.g;
      albedoData[c4 + 2] = s.b;
      // Canonical BRBGW encoding contract: encode band ID (0..4) in alpha channel
      albedoData[c4 + 3] = Math.round(s.primaryBand * 51);
    }
  }

  // Compute tangent-space normal map from spherical elevation derivatives
  const bumpStrength = Math.min(8.0, 2.4 + depth * 0.25);
  for (let py = 0; py < tileSize; py++) {
    const y0 = Math.max(0, py - 1);
    const y1 = Math.min(tileSize - 1, py + 1);
    for (let px = 0; px < tileSize; px++) {
      const x0 = Math.max(0, px - 1);
      const x1 = Math.min(tileSize - 1, px + 1);

      const hL = heightField[py * tileSize + x0];
      const hR = heightField[py * tileSize + x1];
      const hD = heightField[y0 * tileSize + px];
      const hU = heightField[y1 * tileSize + px];

      const dx = (hR - hL) * bumpStrength;
      const dy = (hU - hD) * bumpStrength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const c4 = (py * tileSize + px) * 4;
      normalData[c4] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalData[c4 + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalData[c4 + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      const h01 = Math.max(0, Math.min(1, heightField[py * tileSize + px] * 0.5 + 0.5));
      normalData[c4 + 3] = Math.round(h01 * 255);
    }
  }

  const response: TileWorkerResponse = {
    requestId,
    nodeKey,
    tileSize,
    albedoData,
    normalData,
    positions,
    normals,
    uvs,
    indices,
    patchCenterDouble,
    boundingRadiusM: Math.sqrt(maxDistSq) + skirtDepthM,
  };

  // Zero-copy Transferable handoff to main thread
  ctx.postMessage(response, [
    albedoData.buffer,
    normalData.buffer,
    positions.buffer,
    normals.buffer,
    uvs.buffer,
    indices.buffer,
  ]);
};
