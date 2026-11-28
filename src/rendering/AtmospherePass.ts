import * as THREE from 'three';
import { DoubleVec3 } from '../core/DoubleVec3';
import { PLANET_RADIUS_M } from '../core/PlanetaryConstants';

const ATMO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vRayDir;

  void main() {
    // Unit sky-dome centered strictly at the RTE camera origin (0, 0, 0)
    vRayDir = position;
    vec4 clipPos = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = clipPos.xyww;
  }
`;

/**
 * Analytical Rayleigh/Mie Earth-Heaven Atmospheric Scattering Shader.
 * Uses normalized altitude h = altitudeM / R so ray-sphere intersection maintains
 * full Float32 precision from 2,500,000 km orbital view down to 1 m surface level.
 */
const ATMO_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uCameraUp;
  uniform float uCameraAltNorm;   // altitudeM / R (precision-safe down to 1e-9)
  uniform vec3 uSunDirection;

  varying vec3 vRayDir;

  const float ATMO_RATIO = 1.045; // Atmosphere shell radius = 1.045 * R

  vec2 intersectSphereNorm(vec3 up, float h, vec3 rd, float radiusRatio) {
    float r0 = 1.0 + h;
    float b = r0 * dot(up, rd);
    // Avoid catastrophic cancellation at small h: (1 + h)^2 - k^2 = h^2 + 2h + (1 - k^2)
    float c = h * h + 2.0 * h + (1.0 - radiusRatio * radiusRatio);
    float disc = b * b - c;
    if (disc < 0.0) return vec2(-1.0);
    float s = sqrt(disc);
    return vec2(-b - s, -b + s);
  }

  void main() {
    vec3 rd = normalize(vRayDir);
    vec3 sunDir = normalize(uSunDirection);

    vec2 atmoHit = intersectSphereNorm(uCameraUp, uCameraAltNorm, rd, ATMO_RATIO);
    if (atmoHit.y <= 0.0) {
      discard;
    }

    vec2 groundHit = intersectSphereNorm(uCameraUp, uCameraAltNorm, rd, 0.9996);

    float tStart = max(0.0, atmoHit.x);
    float tEnd = groundHit.x > 0.0 ? min(atmoHit.y, groundHit.x) : atmoHit.y;
    float pathLen = max(0.0, tEnd - tStart);

    // Sample atmospheric optical depth along ray
    const int STEPS = 8;
    float stepSize = pathLen / float(STEPS);
    vec3 ro = uCameraUp * (1.0 + uCameraAltNorm);

    vec3 rayleighAcc = vec3(0.0);
    float mieAcc = 0.0;
    float scaleHeight = 0.0115;

    for (int i = 0; i < STEPS; i++) {
      float t = tStart + (float(i) + 0.5) * stepSize;
      vec3 samplePos = ro + rd * t;
      float r = length(samplePos);
      float hLocal = max(0.0, r - 1.0);
      float density = exp(-hLocal / scaleHeight);

      float sunDot = dot(normalize(samplePos), sunDir);
      float sunVis = smoothstep(-0.22, 0.25, sunDot);

      rayleighAcc += density * sunVis * stepSize;
      mieAcc += density * exp(-hLocal / 0.004) * sunVis * stepSize;
    }

    float mu = dot(rd, sunDir);
    float rayleighPhase = 0.75 * (1.0 + mu * mu);
    float g = 0.76;
    float miePhase = (1.0 - g * g) / (4.0 * 3.14159 * pow(1.0 + g * g - 2.0 * g * mu, 1.5));

    // Earth-Heaven azure Rayleigh + Primordial gold/warm horizon Mie tint
    vec3 betaRayleigh = vec3(0.22, 0.54, 1.0);
    vec3 betaMie = vec3(1.0, 0.74, 0.48);

    vec3 color =
      betaRayleigh * rayleighAcc * rayleighPhase * 15.0 +
      betaMie * mieAcc * miePhase * 2.0;

    float opacity = clamp(length(color) * 1.1, 0.0, 0.9);
    // Fade atmospheric veil smoothly over the solid planet disk from orbit
    if (groundHit.x > 0.0 && uCameraAltNorm > 0.04) {
      opacity *= 0.20;
    }
    // Suppress downward additive wash when standing on the planetary surface
    if (uCameraAltNorm < 0.02) {
      float aboveHorizon = smoothstep(-0.08, 0.04, dot(rd, uCameraUp));
      opacity *= aboveHorizon;
    }

    gl_FragColor = vec4(color, opacity);
  }
`;

export class AtmospherePass {
  public readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;

  constructor(sunDirection: THREE.Vector3) {
    const geometry = new THREE.SphereGeometry(1, 48, 32);
    const material = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERTEX_SHADER,
      fragmentShader: ATMO_FRAGMENT_SHADER,
      uniforms: {
        uCameraUp: { value: new THREE.Vector3(0, 0, 1) },
        uCameraAltNorm: { value: 2.5 },
        uSunDirection: { value: sunDirection.clone() },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  public update(
    cameraPosDouble: Readonly<DoubleVec3>,
    cameraAltitudeM: number,
    sunDirection: THREE.Vector3
  ): void {
    const invLen = 1 / cameraPosDouble.length();
    const u = this.mesh.material.uniforms;
    u.uCameraUp.value.set(
      cameraPosDouble.x * invLen,
      cameraPosDouble.y * invLen,
      cameraPosDouble.z * invLen
    );
    u.uCameraAltNorm.value = cameraAltitudeM / PLANET_RADIUS_M;
    u.uSunDirection.value.copy(sunDirection);
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
