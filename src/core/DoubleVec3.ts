import * as THREE from 'three';

/**
 * 64-bit IEEE-754 Double-Precision Vector3 for 10^9 m planetary coordinates.
 * Provides sub-micrometer precision at R = 1,000,000 km and CPU-side
 * Relative-to-Eye (RTE) origin rebasing before GPU Float32 upload.
 */
export class DoubleVec3 {
  public x: number;
  public y: number;
  public z: number;

  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  public set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }

  public copy(v: Readonly<DoubleVec3>): this {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }

  public clone(): DoubleVec3 {
    return new DoubleVec3(this.x, this.y, this.z);
  }

  public add(v: Readonly<DoubleVec3>): DoubleVec3 {
    return new DoubleVec3(this.x + v.x, this.y + v.y, this.z + v.z);
  }

  public addScaledVector(v: Readonly<DoubleVec3>, s: number): this {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }

  public sub(v: Readonly<DoubleVec3>): DoubleVec3 {
    return new DoubleVec3(this.x - v.x, this.y - v.y, this.z - v.z);
  }

  public scale(s: number): DoubleVec3 {
    return new DoubleVec3(this.x * s, this.y * s, this.z * s);
  }

  public multiplyScalar(s: number): this {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }

  public dot(v: Readonly<DoubleVec3>): number {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  public cross(v: Readonly<DoubleVec3>): DoubleVec3 {
    return new DoubleVec3(
      this.y * v.z - this.z * v.y,
      this.z * v.x - this.x * v.z,
      this.x * v.y - this.y * v.x
    );
  }

  public lengthSq(): number {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }

  public length(): number {
    return Math.hypot(this.x, this.y, this.z);
  }

  public distanceTo(v: Readonly<DoubleVec3>): number {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z);
  }

  public normalize(): this {
    const len = this.length();
    if (len > 0) {
      const inv = 1 / len;
      this.x *= inv;
      this.y *= inv;
      this.z *= inv;
    }
    return this;
  }

  public normalized(): DoubleVec3 {
    return this.clone().normalize();
  }

  /**
   * Relative-to-Eye (RTE) CPU Origin Rebasing:
   * Subtracts camera's 64-bit global position in double precision BEFORE
   * narrowing to Float32 THREE.Vector3 for WebGL upload.
   */
  public toRelativeFloat32(
    cameraOrigin: Readonly<DoubleVec3>,
    out = new THREE.Vector3()
  ): THREE.Vector3 {
    return out.set(
      this.x - cameraOrigin.x,
      this.y - cameraOrigin.y,
      this.z - cameraOrigin.z
    );
  }

  /**
   * Split 64-bit components into [highFloat32, lowFloat32] pairs
   * for GPU Emulated Double-Single (DS) shaders when needed.
   */
  public toSplitFloat32(): {
    high: [number, number, number];
    low: [number, number, number];
  } {
    const hx = Math.fround(this.x);
    const hy = Math.fround(this.y);
    const hz = Math.fround(this.z);
    return {
      high: [hx, hy, hz],
      low: [
        Math.fround(this.x - hx),
        Math.fround(this.y - hy),
        Math.fround(this.z - hz),
      ],
    };
  }

  public toTuple(): [number, number, number] {
    return [this.x, this.y, this.z];
  }

  public static fromTuple(t: readonly [number, number, number]): DoubleVec3 {
    return new DoubleVec3(t[0], t[1], t[2]);
  }
}
