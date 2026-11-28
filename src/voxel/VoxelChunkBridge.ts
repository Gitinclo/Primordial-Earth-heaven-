import * as THREE from 'three';
import { DoubleVec3 } from '../core/DoubleVec3';
import {
  BRBGW_PALETTE,
  BrbgwBand,
  VOXEL_MOUNT_ALTITUDE_M,
} from '../core/PlanetaryConstants';
import { getSurfaceFrame, SurfaceAnchorFrame } from './SurfaceAnchorFrame';

export const VOXEL_CHUNK_SIZE = 32; // 32x32x32 voxel grid
export const VOXEL_PITCH_M = 1.5;   // 1.5 m per voxel block (48 m x 48 m citadel plot)

/**
 * WebSocket / PostgreSQL MMORPG Delta Packet for persistent Castle Warfare & Voxel edits.
 */
export interface VoxelDeltaMutation {
  sectorLat: number;
  sectorLon: number;
  localX: number;
  localY: number;
  localZ: number;
  /** 0=Air, 1..5 = BrbgwBand + 1 */
  materialId: number;
  timestampMs: number;
}

const FACE_NORMALS: readonly [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const FACE_CORNERS: readonly (readonly [number, number, number][])[] = [
  // +X
  [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
  // -X
  [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
  // +Y
  [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
  // -Y
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
  // +Z
  [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  // -Z
  [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
];

/**
 * Mounts face-culled 32x32x32 BRBGW voxel chunks & Castle Warfare citadels
 * flush onto the curved planetary SurfaceAnchorFrame when altitude < 2.5 km.
 * Positioned using 64-bit RTE origin rebasing so voxels have zero jitter.
 */
export class VoxelChunkBridge {
  public readonly group = new THREE.Group();
  public activeFrame: SurfaceAnchorFrame | null = null;
  public isMounted = false;
  public activeVoxelCount = 0;

  private chunkMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;
  private beaconGroup: THREE.Group | null = null;
  private beaconCrystal: THREE.Mesh | null = null;
  private mountedKey = '';
  private readonly pendingDeltas: VoxelDeltaMutation[] = [];

  /**
   * Synchronizes the 32x32x32 voxel sector with the camera's sub-surface anchor.
   */
  public update(
    cameraPosDouble: Readonly<DoubleVec3>,
    cameraAltitudeM: number,
    latDeg: number,
    lonDeg: number,
    elapsedSeconds: number
  ): void {
    if (cameraAltitudeM > VOXEL_MOUNT_ALTITUDE_M) {
      if (this.isMounted) this.unmount();
      return;
    }

    // Offset anchor North along the camera's surface pitch sightline (at 45 m altitude
    // with 52° pitch, sightline hits the ground ~57 m North ≈ 0.0000033 deg latitude)
    // so diving to 45 m / 160 m frames the 32x32x32 citadel heroically in center view.
    const forwardBiasDeg = cameraAltitudeM < 300 ? 0.0000033 : 0.0000018;
    const snapDeg = 0.0000035; // ~61 m sector grid on R = 1,000,000 km sphere
    const snappedLat = Math.round((latDeg + forwardBiasDeg) / snapDeg) * snapDeg;
    const snappedLon = Math.round(lonDeg / snapDeg) * snapDeg;
    const sectorKey = `${snappedLat.toFixed(6)}:${snappedLon.toFixed(6)}`;

    if (!this.isMounted || this.mountedKey !== sectorKey) {
      this.mountSector(snappedLat, snappedLon, sectorKey);
    }

    // 64-bit RTE origin rebasing of mounted voxel chunk every frame
    if (this.activeFrame && this.chunkMesh) {
      this.activeFrame.originDouble.toRelativeFloat32(
        cameraPosDouble,
        this.group.position
      );
      if (this.beaconCrystal) {
        this.beaconCrystal.rotation.y = elapsedSeconds * 0.9;
        this.beaconCrystal.position.y =
          31.5 + Math.sin(elapsedSeconds * 2.2) * 0.65;
      }
    }
  }

  private mountSector(latDeg: number, lonDeg: number, sectorKey: string): void {
    this.unmount();

    const frame = getSurfaceFrame(latDeg, lonDeg);
    this.activeFrame = frame;
    this.mountedKey = sectorKey;

    const voxels = this.generateBrbgwChunkVoxels(frame.brbgwBand);
    const { geometry, solidCount } = this.buildCulledChunkGeometry(voxels);

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.12,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;

    // Composite secondary + accent architecture: metallic spire ring, floating realm crystal,
    // and 4 corner watchtower braziers for strong PBR roughness/metalness contrast
    const accentColor = this.getRealmAccentHex(frame.brbgwBand);
    const beaconGroup = new THREE.Group();

    const ringGeo = new THREE.TorusGeometry(3.2, 0.38, 12, 28);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.24,
      metalness: 0.86,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.5;
    ringMesh.position.set(0, 27.5, 0);
    ringMesh.frustumCulled = false;
    beaconGroup.add(ringMesh);

    const crystalGeo = new THREE.OctahedronGeometry(2.1, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.65,
      roughness: 0.16,
      metalness: 0.75,
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.position.set(0, 31.5, 0);
    crystalMesh.scale.set(0.85, 1.45, 0.85);
    crystalMesh.frustumCulled = false;
    beaconGroup.add(crystalMesh);

    // 4 Corner tower metallic cap crowns + emissive cores
    const crownGeo = new THREE.CylinderGeometry(1.75, 2.05, 0.7, 8);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.8,
    });
    const brazierGeo = new THREE.SphereGeometry(0.95, 12, 10);
    const brazierMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
    });

    const towerCoords = [
      [-9.75, -9.75],
      [9.75, -9.75],
      [-9.75, 9.75],
      [9.75, 9.75],
    ];
    for (const [tx, tz] of towerCoords) {
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.set(tx, 21.3, tz);
      crown.frustumCulled = false;
      beaconGroup.add(crown);

      const orb = new THREE.Mesh(brazierGeo, brazierMat);
      orb.position.set(tx, 22.8, tz);
      orb.frustumCulled = false;
      beaconGroup.add(orb);
    }

    // Orient composite citadel flush with spherical TBN frame
    this.group.quaternion.setFromRotationMatrix(frame.basisMatrix4);
    this.group.add(mesh);
    this.group.add(beaconGroup);

    this.chunkMesh = mesh;
    this.beaconGroup = beaconGroup;
    this.beaconCrystal = crystalMesh;
    this.activeVoxelCount = solidCount;
    this.isMounted = true;
  }

  private getRealmAccentHex(band: BrbgwBand): number {
    switch (band) {
      case BrbgwBand.BLACK:
        return 0xdc2626; // ShadowRealm crimson rift crystal
      case BrbgwBand.RED:
        return 0xf97316; // Primordial ember orange
      case BrbgwBand.BLUE:
        return 0x38bdf8; // Astral spirit cyan
      case BrbgwBand.GREEN:
        return 0xf8fafc; // Voxel-Realms banner white-gold
      case BrbgwBand.WHITE:
        return 0x2563eb; // Celestial azure aether
    }
  }

  /**
   * Populates 32x32x32 voxel array mapped directly to canonical BRBGW band IDs
   * (0=Black, 1=Red, 2=Blue, 3=Green, 4=White), including Castle Warfare bastions
   * and an ascension sanctuary spire.
   */
  private generateBrbgwChunkVoxels(band: BrbgwBand): Uint8Array {
    const N = VOXEL_CHUNK_SIZE;
    const data = new Uint8Array(N * N * N);
    const idx = (x: number, y: number, z: number) => (y * N + z) * N + x;

    // Stored value = (BrbgwBand + 1), 0 = Air
    const baseMat = band + 1;

    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        // Foundation plinth + gentle undulating realm terrain pad
        const wave = Math.round(
          Math.sin(x * 0.25) * Math.cos(z * 0.25) * 1.4 + 4
        );
        for (let y = 0; y < wave; y++) {
          data[idx(x, y, z)] = baseMat;
        }
      }
    }

    const accentMat =
      band === BrbgwBand.GREEN
        ? BrbgwBand.WHITE + 1
        : band === BrbgwBand.RED
          ? BrbgwBand.BLACK + 1
          : band === BrbgwBand.BLACK
            ? BrbgwBand.RED + 1
            : band === BrbgwBand.WHITE
              ? BrbgwBand.BLUE + 1
              : BrbgwBand.WHITE + 1;

    // Build Castle Warfare bastion perimeter (8..23 in XZ)
    for (let z = 8; z <= 23; z++) {
      for (let x = 8; x <= 23; x++) {
        const isWall = x === 8 || x === 23 || z === 8 || z === 23;
        const isTower = (x <= 10 || x >= 21) && (z <= 10 || z >= 21);

        if (isTower) {
          for (let y = 4; y <= 15; y++) {
            data[idx(x, y, z)] = y >= 14 ? accentMat : baseMat;
          }
        } else if (isWall) {
          // Leave South siege gateway open on Z=8 (facing camera)
          const isGate = z === 8 && x >= 14 && x <= 17;
          if (!isGate) {
            const wallHeight = (x + z) % 2 === 0 ? 11 : 10;
            for (let y = 4; y <= wallHeight; y++) {
              data[idx(x, y, z)] = y === wallHeight ? accentMat : baseMat;
            }
          }
        }
      }
    }

    // Central realm altar & ascension spire pedestal
    for (let y = 4; y <= 19; y++) {
      const r = y < 9 ? 2 : y < 15 ? 1 : 0;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          data[idx(15 + dx, y, 15 + dz)] = y % 3 === 0 ? accentMat : baseMat;
        }
      }
    }

    // Apply any locally buffered MMORPG delta mutations
    for (const delta of this.pendingDeltas) {
      if (
        delta.localX >= 0 && delta.localX < N &&
        delta.localY >= 0 && delta.localY < N &&
        delta.localZ >= 0 && delta.localZ < N
      ) {
        data[idx(delta.localX, delta.localY, delta.localZ)] = delta.materialId;
      }
    }

    return data;
  }

  /**
   * Face-culled meshing: emits only boundary faces touching air,
   * packing the entire 32x32x32 voxel fortress into a single GPU draw call.
   */
  private buildCulledChunkGeometry(voxels: Uint8Array): {
    geometry: THREE.BufferGeometry;
    solidCount: number;
  } {
    const N = VOXEL_CHUNK_SIZE;
    const halfOffset = N * VOXEL_PITCH_M * 0.5;
    const get = (x: number, y: number, z: number) => {
      if (x < 0 || x >= N || y < 0 || y >= N || z < 0 || z >= N) return 0;
      return voxels[(y * N + z) * N + x];
    };

    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    let solidCount = 0;
    let vertOffset = 0;

    for (let y = 0; y < N; y++) {
      for (let z = 0; z < N; z++) {
        for (let x = 0; x < N; x++) {
          const val = get(x, y, z);
          if (val === 0) continue;
          solidCount++;

          const band = (val - 1) as BrbgwBand;
          const rgb = BRBGW_PALETTE[band]?.rgb ?? [200, 200, 200];
          // Convert sRGB palette to linear vertex color for MeshStandardMaterial
          const cObj = new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255).convertSRGBToLinear();

          for (let f = 0; f < 6; f++) {
            const [nx, ny, nz] = FACE_NORMALS[f];
            if (get(x + nx, y + ny, z + nz) !== 0) continue;

            const shade = ny > 0 ? 1.0 : ny < 0 ? 0.52 : nx !== 0 ? 0.8 : 0.9;

            const corners = FACE_CORNERS[f];
            for (let c = 0; c < 4; c++) {
              const [cx, cy, cz] = corners[c];
              positions.push(
                (x + cx) * VOXEL_PITCH_M - halfOffset,
                (y + cy) * VOXEL_PITCH_M - 3.5,
                (z + cz) * VOXEL_PITCH_M - halfOffset
              );
              normals.push(nx, ny, nz);
              colors.push(cObj.r * shade, cObj.g * shade, cObj.b * shade);
            }

            indices.push(
              vertOffset,
              vertOffset + 1,
              vertOffset + 2,
              vertOffset,
              vertOffset + 2,
              vertOffset + 3
            );
            vertOffset += 4;
          }
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    return { geometry, solidCount };
  }

  /** Hook for WebSocket / PostgreSQL Castle Warfare voxel delta synchronization */
  public applyDeltaMutation(delta: VoxelDeltaMutation): void {
    this.pendingDeltas.push(delta);
    if (this.activeFrame) {
      this.mountSector(
        this.activeFrame.latDeg,
        this.activeFrame.lonDeg,
        this.mountedKey
      );
    }
  }

  public unmount(): void {
    if (this.chunkMesh) {
      this.group.remove(this.chunkMesh);
      this.chunkMesh.geometry.dispose();
      this.chunkMesh.material.dispose();
      this.chunkMesh = null;
    }
    if (this.beaconGroup) {
      this.group.remove(this.beaconGroup);
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      this.beaconGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (!disposedGeos.has(obj.geometry)) {
            obj.geometry.dispose();
            disposedGeos.add(obj.geometry);
          }
          if (obj.material instanceof THREE.Material && !disposedMats.has(obj.material)) {
            obj.material.dispose();
            disposedMats.add(obj.material);
          }
        }
      });
      this.beaconGroup = null;
      this.beaconCrystal = null;
    }
    this.activeFrame = null;
    this.isMounted = false;
    this.activeVoxelCount = 0;
  }

  public dispose(): void {
    this.unmount();
  }
}
