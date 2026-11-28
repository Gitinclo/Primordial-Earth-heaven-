import * as THREE from 'three';
import {
  CubeFace,
  computePatchArcLengthM,
  computePxPerKm2,
  computeTexelSpacingM,
  cubeFaceUVToUnitSphere,
} from '../core/CubeSphereMath';
import { DoubleVec3 } from '../core/DoubleVec3';
import {
  MAX_ACTIVE_TILES,
  MAX_QUADTREE_DEPTH,
  PATCH_GRID_SEGMENTS,
  PLANET_RADIUS_M,
  TILE_TEXTURE_SIZE,
} from '../core/PlanetaryConstants';
import { createPlanetPatchMaterial } from '../rendering/PlanetMaterial';
import type { TileWorkerRequest, TileWorkerResponse } from './TileWorker';

/**
 * Calibrated screen-space split threshold so that at altitude < 2 km,
 * sub-camera leaves split cleanly to depth 21 (<= 2.93 m/px, >= 116k px/km²),
 * satisfying the >= 36,000 px/km² (<= 5.27 m/px) invariant.
 */
const SPLIT_SCREEN_PX_THRESHOLD = 420;
const MERGE_HYSTERESIS_FACTOR = 0.45;

export interface QuadtreeStats {
  activeLeafCount: number;
  cachedTileCount: number;
  pendingJobs: number;
  maxActiveDepth: number;
  effectiveMetersPerPx: number;
  effectivePxPerKm2: number;
}

export class QuadtreeNode {
  public readonly key: string;
  public readonly face: CubeFace;
  public readonly uMin: number;
  public readonly uMax: number;
  public readonly vMin: number;
  public readonly vMax: number;
  public readonly depth: number;
  public readonly parent: QuadtreeNode | null;

  public readonly centerDir: DoubleVec3;
  public centerDouble: DoubleVec3;
  public boundingRadiusM: number;
  public readonly patchArcLengthM: number;

  public children: [QuadtreeNode, QuadtreeNode, QuadtreeNode, QuadtreeNode] | null = null;
  public mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  public albedoTexture: THREE.DataTexture | null = null;
  public normalTexture: THREE.DataTexture | null = null;

  public isLoaded = false;
  public isRequested = false;
  public lastUsedFrame = 0;

  constructor(
    face: CubeFace,
    uMin: number,
    uMax: number,
    vMin: number,
    vMax: number,
    depth: number,
    parent: QuadtreeNode | null
  ) {
    this.face = face;
    this.uMin = uMin;
    this.uMax = uMax;
    this.vMin = vMin;
    this.vMax = vMax;
    this.depth = depth;
    this.parent = parent;
    this.key = `${face}:${depth}:${uMin.toFixed(9)}:${vMin.toFixed(9)}`;

    const uMid = (uMin + uMax) * 0.5;
    const vMid = (vMin + vMax) * 0.5;
    this.centerDir = cubeFaceUVToUnitSphere(face, uMid, vMid);
    this.centerDouble = this.centerDir.scale(PLANET_RADIUS_M);
    this.patchArcLengthM = computePatchArcLengthM(depth);
    this.boundingRadiusM = this.patchArcLengthM * 0.85 + 32_000;
  }

  public allChildrenLoaded(): boolean {
    return (
      this.children !== null &&
      this.children[0].isLoaded &&
      this.children[1].isLoaded &&
      this.children[2].isLoaded &&
      this.children[3].isLoaded
    );
  }

  public split(): void {
    if (this.children !== null || this.depth >= MAX_QUADTREE_DEPTH) return;
    const uMid = (this.uMin + this.uMax) * 0.5;
    const vMid = (this.vMin + this.vMax) * 0.5;
    const d = this.depth + 1;

    this.children = [
      new QuadtreeNode(this.face, this.uMin, uMid, this.vMin, vMid, d, this),
      new QuadtreeNode(this.face, uMid, this.uMax, this.vMin, vMid, d, this),
      new QuadtreeNode(this.face, this.uMin, uMid, vMid, this.vMax, d, this),
      new QuadtreeNode(this.face, uMid, this.uMax, vMid, this.vMax, d, this),
    ];
  }

  public attachTileData(
    res: TileWorkerResponse,
    sunDirection: THREE.Vector3,
    planetGroup: THREE.Group,
    maxAnisotropy: number
  ): void {
    this.disposeGpuResources(planetGroup);

    this.centerDouble = DoubleVec3.fromTuple(res.patchCenterDouble);
    this.boundingRadiusM = res.boundingRadiusM;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(res.positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(res.normals, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(res.uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(res.indices, 1));
    geometry.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(0, 0, 0),
      res.boundingRadiusM
    );

    const albedoTexture = new THREE.DataTexture(
      res.albedoData,
      res.tileSize,
      res.tileSize,
      THREE.RGBAFormat
    );
    albedoTexture.colorSpace = THREE.SRGBColorSpace;
    albedoTexture.wrapS = THREE.ClampToEdgeWrapping;
    albedoTexture.wrapT = THREE.ClampToEdgeWrapping;
    albedoTexture.magFilter = THREE.LinearFilter;
    albedoTexture.minFilter = THREE.LinearMipmapLinearFilter;
    albedoTexture.anisotropy = maxAnisotropy;
    albedoTexture.generateMipmaps = true;
    albedoTexture.needsUpdate = true;

    const normalTexture = new THREE.DataTexture(
      res.normalData,
      res.tileSize,
      res.tileSize,
      THREE.RGBAFormat
    );
    normalTexture.colorSpace = THREE.NoColorSpace;
    normalTexture.wrapS = THREE.ClampToEdgeWrapping;
    normalTexture.wrapT = THREE.ClampToEdgeWrapping;
    normalTexture.magFilter = THREE.LinearFilter;
    normalTexture.minFilter = THREE.LinearMipmapLinearFilter;
    normalTexture.anisotropy = maxAnisotropy;
    normalTexture.generateMipmaps = true;
    normalTexture.needsUpdate = true;

    const material = createPlanetPatchMaterial(
      albedoTexture,
      normalTexture,
      sunDirection
    );

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; // Handled in 64-bit RTE by PlanetQuadtreeManager
    mesh.visible = false;

    this.albedoTexture = albedoTexture;
    this.normalTexture = normalTexture;
    this.mesh = mesh;
    this.isLoaded = true;
    this.isRequested = false;

    planetGroup.add(mesh);
  }

  public disposeGpuResources(planetGroup: THREE.Group): void {
    if (this.mesh) {
      planetGroup.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
      this.mesh = null;
    }
    if (this.albedoTexture) {
      this.albedoTexture.dispose();
      this.albedoTexture = null;
    }
    if (this.normalTexture) {
      this.normalTexture.dispose();
      this.normalTexture = null;
    }
    this.isLoaded = false;
    this.isRequested = false;
  }
}

/**
 * Manages the 6 Cube-Sphere Quadtree roots, Web Worker pool,
 * 64-bit RTE origin rebasing, and strict 512-tile LRU GPU cache.
 */
export class PlanetQuadtreeManager {
  public readonly planetGroup = new THREE.Group();
  private readonly roots: QuadtreeNode[] = [];
  private readonly nodeRegistry = new Map<string, QuadtreeNode>();
  private readonly loadedCache = new Map<string, QuadtreeNode>();
  private readonly workers: Worker[] = [];
  private readonly pendingRequests = new Map<number, QuadtreeNode>();
  private readonly sunDirection: THREE.Vector3;
  private readonly maxAnisotropy: number;

  private nextWorkerIndex = 0;
  private nextRequestId = 1;
  private frameCounter = 0;

  // Scratch objects pre-allocated outside render loop to eliminate per-frame GC churn
  private readonly frustum = new THREE.Frustum();
  private readonly projViewMatrix = new THREE.Matrix4();
  private readonly tempSphere = new THREE.Sphere();
  private readonly tempRelPos = new THREE.Vector3();

  public stats: QuadtreeStats = {
    activeLeafCount: 0,
    cachedTileCount: 0,
    pendingJobs: 0,
    maxActiveDepth: 0,
    effectiveMetersPerPx: computeTexelSpacingM(0),
    effectivePxPerKm2: computePxPerKm2(0),
  };

  constructor(sunDirection: THREE.Vector3, maxAnisotropy = 4) {
    this.sunDirection = sunDirection;
    this.maxAnisotropy = maxAnisotropy;

    for (let f = 0; f < 6; f++) {
      const root = new QuadtreeNode(f as CubeFace, -1, 1, -1, 1, 0, null);
      this.roots.push(root);
      this.nodeRegistry.set(root.key, root);
    }

    const workerCount = Math.max(
      2,
      Math.min(4, (navigator.hardwareConcurrency || 4) - 1)
    );
    for (let i = 0; i < workerCount; i++) {
      const worker = new Worker(new URL('./TileWorker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (e: MessageEvent<TileWorkerResponse>) =>
        this.handleWorkerResponse(e.data);
      this.workers.push(worker);
    }
  }

  private enqueueNode(node: QuadtreeNode): void {
    if (node.isLoaded || node.isRequested) return;
    if (this.pendingRequests.size > 48) return;

    node.isRequested = true;
    const requestId = this.nextRequestId++;
    this.pendingRequests.set(requestId, node);
    this.nodeRegistry.set(node.key, node);

    const payload: TileWorkerRequest = {
      requestId,
      nodeKey: node.key,
      face: node.face,
      uMin: node.uMin,
      uMax: node.uMax,
      vMin: node.vMin,
      vMax: node.vMax,
      depth: node.depth,
      tileSize: TILE_TEXTURE_SIZE,
      gridSegments: PATCH_GRID_SEGMENTS,
    };

    const worker = this.workers[this.nextWorkerIndex];
    this.nextWorkerIndex = (this.nextWorkerIndex + 1) % this.workers.length;
    worker.postMessage(payload);
  }

  private handleWorkerResponse(res: TileWorkerResponse): void {
    const node = this.pendingRequests.get(res.requestId);
    this.pendingRequests.delete(res.requestId);
    if (!node || !this.nodeRegistry.has(res.nodeKey)) return;

    node.attachTileData(
      res,
      this.sunDirection,
      this.planetGroup,
      this.maxAnisotropy
    );
    node.lastUsedFrame = this.frameCounter;
    this.loadedCache.set(node.key, node);
  }

  /**
   * Main per-frame update:
   * 1. Evaluates view-dependent screen-space error in 64-bit space
   * 2. Performs spherical horizon culling + RTE frustum culling
   * 3. Rebases visible mesh positions via 64-bit subtraction (patchCenter - cameraPos)
   * 4. Enforces strict 512-tile LRU eviction with immediate .dispose()
   */
  public update(
    camera: THREE.PerspectiveCamera,
    cameraPosDouble: Readonly<DoubleVec3>,
    cameraAltitudeM: number,
    viewportHeightPx: number,
    elapsedSeconds: number
  ): void {
    this.frameCounter++;

    camera.updateMatrixWorld();
    this.projViewMatrix.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    );
    this.frustum.setFromProjectionMatrix(this.projViewMatrix);

    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const camDistFromOrigin = cameraPosDouble.length();
    const camDir = cameraPosDouble.scale(1 / camDistFromOrigin);
    const horizonCos =
      PLANET_RADIUS_M / Math.max(PLANET_RADIUS_M + 1, camDistFromOrigin);

    let activeLeaves = 0;
    let maxDepth = 0;
    const queuedThisFrame: Array<{ node: QuadtreeNode; distM: number }> = [];

    for (const cached of this.loadedCache.values()) {
      if (cached.mesh) cached.mesh.visible = false;
    }

    const isNodeVisible = (node: QuadtreeNode): boolean => {
      if (node.depth === 0) return true;
      const angularHalfSpan = Math.min(
        Math.PI * 0.55,
        (node.patchArcLengthM * 1.25) / PLANET_RADIUS_M
      );
      const cosDot = node.centerDir.dot(camDir);
      const minVisibleCos = Math.cos(
        Math.acos(Math.min(1, horizonCos)) + angularHalfSpan
      );
      if (cosDot < minVisibleCos) return false;

      node.centerDouble.toRelativeFloat32(cameraPosDouble, this.tempRelPos);
      this.tempSphere.center.copy(this.tempRelPos);
      this.tempSphere.radius = node.boundingRadiusM;
      return this.frustum.intersectsSphere(this.tempSphere);
    };

    const renderNodeMesh = (node: QuadtreeNode) => {
      if (!node.mesh) return;
      node.mesh.visible = true;
      node.centerDouble.toRelativeFloat32(cameraPosDouble, node.mesh.position);
      const u = node.mesh.material.uniforms;
      u.uTime.value = elapsedSeconds;
      u.uCameraAltitudeM.value = cameraAltitudeM;
      u.uSunDirection.value.copy(this.sunDirection);
      activeLeaves++;
      if (node.depth > maxDepth) maxDepth = node.depth;
    };

    const scheduleRequest = (node: QuadtreeNode, distM: number) => {
      if (!node.isLoaded && !node.isRequested) {
        queuedThisFrame.push({ node, distM });
      }
    };

    // Traverse returns true if the node (or its visible descendants) fully covered its screen area
    const traverse = (node: QuadtreeNode): boolean => {
      node.lastUsedFrame = this.frameCounter;

      if (!isNodeVisible(node)) {
        this.mergeNode(node);
        return true;
      }

      const centerDistM = cameraPosDouble.distanceTo(node.centerDouble);
      const surfaceDistM = Math.max(1.0, centerDistM - node.boundingRadiusM * 0.78);
      const projectedSizePx =
        (node.patchArcLengthM * viewportHeightPx) / (2 * surfaceDistM * tanHalfFov);

      const shouldSplit =
        node.depth < MAX_QUADTREE_DEPTH &&
        projectedSizePx > SPLIT_SCREEN_PX_THRESHOLD;

      const shouldMerge =
        node.children !== null &&
        projectedSizePx < SPLIT_SCREEN_PX_THRESHOLD * MERGE_HYSTERESIS_FACTOR;

      if (shouldSplit) {
        if (!node.children) {
          node.split();
          for (const child of node.children!) {
            this.nodeRegistry.set(child.key, child);
          }
        }

        let allVisibleChildrenCovered = true;
        for (const child of node.children!) {
          if (!isNodeVisible(child)) {
            this.mergeNode(child);
            continue;
          }
          const covered = traverse(child);
          if (!covered) {
            allVisibleChildrenCovered = false;
          }
        }

        if (!allVisibleChildrenCovered) {
          if (node.mesh) {
            renderNodeMesh(node);
            return true;
          }
          if (node.depth <= 2) {
            scheduleRequest(node, surfaceDistM);
          }
          return false;
        }
        return true;
      } else if (shouldMerge) {
        this.mergeNode(node);
      }

      if (!node.isLoaded) {
        scheduleRequest(node, surfaceDistM);
        return false;
      }

      renderNodeMesh(node);
      return true;
    };

    for (const root of this.roots) {
      traverse(root);
    }

    // Prioritize tiles closest to the camera (e.g. Depth 21 foreground around 32^3 voxel citadel)
    if (queuedThisFrame.length > 0) {
      queuedThisFrame.sort((a, b) => a.distM - b.distM);
      for (const item of queuedThisFrame) {
        if (this.pendingRequests.size >= 48) break;
        this.enqueueNode(item.node);
      }
    }

    this.enforceLruCache();

    this.stats = {
      activeLeafCount: activeLeaves,
      cachedTileCount: this.loadedCache.size,
      pendingJobs: this.pendingRequests.size,
      maxActiveDepth: maxDepth,
      effectiveMetersPerPx: computeTexelSpacingM(maxDepth, TILE_TEXTURE_SIZE),
      effectivePxPerKm2: computePxPerKm2(maxDepth, TILE_TEXTURE_SIZE),
    };
  }

  private mergeNode(node: QuadtreeNode): void {
    if (!node.children) return;
    for (const child of node.children) {
      this.disposeSubtree(child);
    }
    node.children = null;
  }

  private disposeSubtree(node: QuadtreeNode): void {
    if (node.children) {
      for (const child of node.children) {
        this.disposeSubtree(child);
      }
      node.children = null;
    }
    node.disposeGpuResources(this.planetGroup);
    this.loadedCache.delete(node.key);
    this.nodeRegistry.delete(node.key);
  }

  /**
   * Strict LRU GPU Cache enforcement (max 512 tiles).
   * Evicts oldest invisible tiles first and immediately calls .dispose().
   */
  private enforceLruCache(): void {
    if (this.loadedCache.size <= MAX_ACTIVE_TILES) return;

    const candidates: QuadtreeNode[] = [];
    for (const node of this.loadedCache.values()) {
      if (node.depth > 0 && (!node.mesh || !node.mesh.visible)) {
        candidates.push(node);
      }
    }

    candidates.sort((a, b) => a.lastUsedFrame - b.lastUsedFrame);

    let toEvict = this.loadedCache.size - MAX_ACTIVE_TILES;
    for (const node of candidates) {
      if (toEvict <= 0) break;
      node.disposeGpuResources(this.planetGroup);
      this.loadedCache.delete(node.key);
      toEvict--;
    }
  }

  public dispose(): void {
    for (const root of this.roots) {
      this.disposeSubtree(root);
    }
    for (const worker of this.workers) {
      worker.terminate();
    }
    this.workers.length = 0;
    this.pendingRequests.clear();
  }
}
