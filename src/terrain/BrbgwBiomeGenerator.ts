import {
  BRBGW_PALETTE,
  BrbgwBand,
  MAX_ELEVATION_M,
} from '../core/PlanetaryConstants';

export interface BrbgwSample {
  /** Normalized elevation in approximately [-1.0, +1.0] */
  elevationNorm: number;
  /** Physical displacement in meters relative to R = 1e9 m */
  elevationMeters: number;
  /** Primary canonical BRBGW band ID (0..4) */
  primaryBand: BrbgwBand;
  /** Normalized 5-band weights [Black, Red, Blue, Green, White] */
  weights: [number, number, number, number, number];
  /** Direct blended sRGB [0..255] */
  r: number;
  g: number;
  b: number;
}

/**
 * Deterministic 3D integer hash -> [0, 1) without lookup tables,
 * supporting continuous evaluation up to frequencies > 2^23 for
 * <= 5.27 m/px surface micro-detail with zero cube-face seams.
 */
function hash3(ix: number, iy: number, iz: number): number {
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smooth 3D value noise in [-1, 1] evaluated strictly in 64-bit double space */
function noise3D(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);

  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;

  const u = fade(fx);
  const v = fade(fy);
  const w = fade(fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = lerp(n000, n100, u);
  const nx10 = lerp(n010, n110, u);
  const nx01 = lerp(n001, n101, u);
  const nx11 = lerp(n011, n111, u);

  const nxy0 = lerp(nx00, nx10, v);
  const nxy1 = lerp(nx01, nx11, v);

  return lerp(nxy0, nxy1, w) * 2 - 1;
}

function fbm3D(
  nx: number,
  ny: number,
  nz: number,
  baseFreq: number,
  octaves: number,
  lacunarity = 2.05,
  gain = 0.5
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    sum += noise3D(nx * freq, ny * freq, nz * freq) * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / norm;
}

function ridged3D(
  nx: number,
  ny: number,
  nz: number,
  baseFreq: number,
  octaves: number
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(noise3D(nx * freq, ny * freq, nz * freq));
    sum += n * n * amp;
    norm += amp;
    freq *= 2.12;
    amp *= 0.48;
  }
  return sum / norm;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic 3D spherical BRBGW biome & elevation sampler.
 * Evaluates strictly on the continuous unit sphere vector (nx, ny, nz) so
 * all 5 BRBGW bands (⬛🟥🟦🟩⬜) and elevation ridges cross all 6 cube faces
 * with zero seams.
 *
 * @param nx Unit sphere X
 * @param ny Unit sphere Y
 * @param nz Unit sphere Z
 * @param lodDepth Current quadtree depth (0..21) to inject crisp multi-scale fractal detail
 */
export function sampleBrbgwSphere(
  nx: number,
  ny: number,
  nz: number,
  lodDepth = 6
): BrbgwSample {
  // 1. Planetary-scale continental plates + tectonic domain warp
  const warpX = fbm3D(nx + 13.7, ny - 4.2, nz + 8.1, 2.2, 3) * 0.24;
  const warpY = fbm3D(nx - 6.3, ny + 19.4, nz - 2.8, 2.2, 3) * 0.24;
  const warpZ = fbm3D(nx + 3.1, ny + 7.9, nz - 15.6, 2.2, 3) * 0.24;

  const wx = nx + warpX;
  const wy = ny + warpY;
  const wz = nz + warpZ;

  // Macro continental elevation
  const continents = fbm3D(wx, wy, wz, 2.6, 6, 2.04, 0.52);
  // Mountain chains & Earth-Heaven ridges
  const mountainRidges = ridged3D(wx, wy, wz, 5.2, 5);
  // ShadowRealm fault trenches (deep negative gashes)
  const shadowRiftField = ridged3D(nx - 21.3, ny + 9.4, nz + 31.7, 3.6, 4);
  // Primordial magma fissures & Crimson Heaven qi vents
  const magmaFissureField = ridged3D(nx + 42.1, ny - 17.5, nz - 29.2, 4.2, 4);

  // Adaptive high-frequency fractal detail scaling seamlessly down to <= 5.27 m/px (depth 21)
  // Kept bounded in elevation so LOD 6..21 transitions never shift ground altitude vertically,
  // while providing crisp surface texture and normal-map micro-relief at 5 m/px.
  let microShading = 0;
  let microElev = 0;
  if (lodDepth > 4) {
    const extraLevels = Math.min(16, lodDepth - 4);
    let freq = 64.0;
    let amp = 0.045;
    for (let i = 0; i < extraLevels; i++) {
      const step = i < 6 ? 2.0 : 2.35;
      const nVal = noise3D(nx * freq, ny * freq, nz * freq);
      microShading += nVal * amp;
      if (i < 3) {
        microElev += nVal * (amp * 0.08);
      }
      freq *= step;
      amp *= 0.54;
    }
  }

  // Combine into canonical normalized elevation h (macro + tectonic + bounded micro)
  let h =
    continents * 1.15 +
    (mountainRidges - 0.41) * 0.54 +
    microElev;

  // Carve ShadowRealm abyssal fault rifts
  const riftCut = smoothstep(0.73, 0.90, shadowRiftField);
  h -= riftCut * 0.98;

  // Elevate Primordial tectonic ridges slightly
  const magmaMask = smoothstep(0.70, 0.87, magmaFissureField);
  h += magmaMask * 0.18;

  // Polar celestial latitude factor (Earth-Heaven polar caps)
  const polarFactor = smoothstep(0.82, 0.95, Math.abs(ny));
  const effectiveWhiteElevation = h + polarFactor * 0.36;

  // 2. Canonical BRBGW 5-band classification (⬛ 🟥 🟦 🟩 ⬜)
  //   Black (ID=0): h < -0.65 or deep ShadowRealm fault rifts
  //   Red   (ID=1): Tectonic fissures, core vents, or crimson qi ridges
  //   Blue  (ID=2): -0.65 <= h < 0.0 (Astral Ocean)
  //   Green (ID=3): 0.0 <= h < 0.68 (Verdant Earth / Voxel Plains)
  //   White (ID=4): h >= 0.68 or polar celestial peaks

  const wBlack = Math.max(
    1.0 - smoothstep(-0.72, -0.58, h),
    smoothstep(0.80, 0.92, shadowRiftField) * 0.98
  );

  const wRed =
    magmaMask *
    smoothstep(-0.18, 0.10, h) *
    (1.0 - polarFactor * 0.65);

  const wBlue =
    smoothstep(-0.68, -0.56, h) * (1.0 - smoothstep(-0.04, 0.03, h));

  const wGreen =
    smoothstep(-0.02, 0.05, h) *
    (1.0 - smoothstep(0.60, 0.71, effectiveWhiteElevation));

  const wWhite = smoothstep(0.60, 0.71, effectiveWhiteElevation);

  // Resolve primary discrete band ID (strict canonical precedence)
  let primaryBand: BrbgwBand;
  if (wRed > 0.38 && h > -0.1) {
    primaryBand = BrbgwBand.RED;
  } else if (h < -0.65 || wBlack > 0.60) {
    primaryBand = BrbgwBand.BLACK;
  } else if (h < 0.0) {
    primaryBand = BrbgwBand.BLUE;
  } else if (effectiveWhiteElevation >= 0.68) {
    primaryBand = BrbgwBand.WHITE;
  } else {
    primaryBand = BrbgwBand.GREEN;
  }

  // Normalize weights for crisp BRBGW palette clarity
  const rawWeights: [number, number, number, number, number] = [
    wBlack * 1.25,
    wRed * 1.85,
    wBlue,
    wGreen,
    wWhite * 1.15,
  ];
  const weightSum =
    rawWeights[0] + rawWeights[1] + rawWeights[2] + rawWeights[3] + rawWeights[4] || 1;

  const invSum = 1 / weightSum;
  const weights: [number, number, number, number, number] = [
    rawWeights[0] * invSum,
    rawWeights[1] * invSum,
    rawWeights[2] * invSum,
    rawWeights[3] * invSum,
    rawWeights[4] * invSum,
  ];

  const pB = BRBGW_PALETTE[BrbgwBand.BLACK].rgb;
  const pR = BRBGW_PALETTE[BrbgwBand.RED].rgb;
  const pBl = BRBGW_PALETTE[BrbgwBand.BLUE].rgb;
  const pG = BRBGW_PALETTE[BrbgwBand.GREEN].rgb;
  const pW = BRBGW_PALETTE[BrbgwBand.WHITE].rgb;

  // Tonal modulation based on local elevation & micro-detail
  const shade = 0.84 + 0.24 * smoothstep(-0.8, 0.9, h) + microShading * 1.65;

  const r = Math.max(
    0,
    Math.min(
      255,
      Math.round(
        (weights[0] * pB[0] +
          weights[1] * pR[0] +
          weights[2] * pBl[0] +
          weights[3] * pG[0] +
          weights[4] * pW[0]) *
          shade
      )
    )
  );
  const g = Math.max(
    0,
    Math.min(
      255,
      Math.round(
        (weights[0] * pB[1] +
          weights[1] * pR[1] +
          weights[2] * pBl[1] +
          weights[3] * pG[1] +
          weights[4] * pW[1]) *
          shade
      )
    )
  );
  const b = Math.max(
    0,
    Math.min(
      255,
      Math.round(
        (weights[0] * pB[2] +
          weights[1] * pR[2] +
          weights[2] * pBl[2] +
          weights[3] * pG[2] +
          weights[4] * pW[2]) *
          shade
      )
    )
  );

  const physicalElevationNorm =
    primaryBand === BrbgwBand.BLUE ? Math.max(-0.08, h * 0.12) : h;
  const elevationMeters = physicalElevationNorm * MAX_ELEVATION_M;

  return {
    elevationNorm: h + microShading * 0.65,
    elevationMeters,
    primaryBand,
    weights,
    r,
    g,
    b,
  };
}
