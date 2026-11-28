import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Compass, Layers, Pause, Play, Plus } from 'lucide-react';
import { latLonToUnitSphere } from '../core/CubeSphereMath';
import { DoubleVec3 } from '../core/DoubleVec3';
import {
  BRBGW_BAND_LIST,
  BRBGW_PALETTE,
  BrbgwBand,
  MAX_ACTIVE_TILES,
  MAX_CAMERA_ALTITUDE_M,
  MAX_QUADTREE_DEPTH,
  MIN_CAMERA_ALTITUDE_M,
  PLANET_RADIUS_KM,
  PLANET_RADIUS_M,
  TARGET_METERS_PER_PX,
  TARGET_PX_PER_KM2,
} from '../core/PlanetaryConstants';
import { AtmospherePass } from '../rendering/AtmospherePass';
import { sampleBrbgwSphere } from '../terrain/BrbgwBiomeGenerator';
import { PlanetQuadtreeManager } from '../terrain/QuadtreeNode';
import { VOXEL_CHUNK_SIZE, VoxelChunkBridge } from '../voxel/VoxelChunkBridge';

interface TelemetryState {
  altitudeM: number;
  latDeg: number;
  lonDeg: number;
  activeLeaves: number;
  cachedTiles: number;
  pendingJobs: number;
  maxDepth: number;
  metersPerPx: number;
  pxPerKm2: number;
  brbgwBand: BrbgwBand;
  brbgwWeights: [number, number, number, number, number];
  voxelMounted: boolean;
  voxelCount: number;
  fps: number;
}

interface RealmBookmark {
  band: BrbgwBand;
  shortName: string;
  hex: string;
  token: string;
  lat: number;
  lon: number;
}

const SUN_DIR_DEFAULT = new THREE.Vector3(0.74, 0.34, 0.58).normalize();

/** Deterministically discovers sunlit representative coordinates inside each of the 5 BRBGW realms */
function discoverBrbgwBookmarks(): RealmBookmark[] {
  const found = new Map<BrbgwBand, { lat: number; lon: number; sunDot: number }>();
  for (let lat = -54; lat <= 78; lat += 4) {
    for (let lon = -160; lon <= 160; lon += 5) {
      const dir = latLonToUnitSphere(lat, lon);
      const sunDot =
        dir.x * SUN_DIR_DEFAULT.x +
        dir.y * SUN_DIR_DEFAULT.y +
        dir.z * SUN_DIR_DEFAULT.z;
      // Only select brightly sunlit locations so every realm dive lands in daylight
      if (sunDot < 0.45) continue;
      const s = sampleBrbgwSphere(dir.x, dir.y, dir.z, 8);
      const existing = found.get(s.primaryBand);
      if (!existing || sunDot > existing.sunDot) {
        found.set(s.primaryBand, { lat, lon, sunDot });
      }
    }
  }
  return BRBGW_BAND_LIST.map((meta) => {
    const coord = found.get(meta.id) ?? { lat: 18, lon: 36 };
    return {
      band: meta.id,
      shortName: meta.shortName,
      hex: meta.hex,
      token: meta.token,
      lat: coord.lat,
      lon: coord.lon,
    };
  });
}

function formatAltitude(altM: number): string {
  if (altM >= 1_000_000) {
    return `${(altM / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} km`;
  }
  if (altM >= 10_000) return `${(altM / 1000).toFixed(1)} km`;
  if (altM >= 1_000) return `${(altM / 1000).toFixed(2)} km`;
  return `${altM.toFixed(1)} m`;
}

function formatDensity(pxPerKm2: number): string {
  if (pxPerKm2 >= 1_000) return `${Math.round(pxPerKm2).toLocaleString()} px/km²`;
  if (pxPerKm2 >= 1) return `${pxPerKm2.toFixed(1)} px/km²`;
  return `${pxPerKm2.toExponential(2)} px/km²`;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const LOG_MIN_ALT = Math.log10(MIN_CAMERA_ALTITUDE_M);
const LOG_MAX_ALT = Math.log10(MAX_CAMERA_ALTITUDE_M);

// Pre-allocated scratch vectors outside render loop (zero GC churn)
const _upVec = new THREE.Vector3();
const _refAxis = new THREE.Vector3();
const _eastVec = new THREE.Vector3();
const _northVec = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _zeroVec = new THREE.Vector3(0, 0, 0);
const _rotMatrix = new THREE.Matrix4();

export const PlanetaryViewport: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bookmarksRef = useRef<RealmBookmark[]>(discoverBrbgwBookmarks());
  const voxelBridgeRef = useRef<VoxelChunkBridge | null>(null);
  const siegeBlockIndexRef = useRef(0);

  const camStateRef = useRef({
    latDeg: 18.0,
    lonDeg: 32.0,
    altitudeM: 2_200_000_000, // Start at 2,200,000 km orbital overview
    targetAltitudeM: 2_200_000_000,
    autoRotate: true,
    isDragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    keysDown: new Set<string>(),
  });

  const [telemetry, setTelemetry] = useState<TelemetryState>({
    altitudeM: 2_200_000_000,
    latDeg: 18.0,
    lonDeg: 32.0,
    activeLeaves: 0,
    cachedTiles: 0,
    pendingJobs: 0,
    maxDepth: 0,
    metersPerPx: 6_135_923,
    pxPerKm2: 0,
    brbgwBand: BrbgwBand.GREEN,
    brbgwWeights: [0, 0, 0, 1, 0],
    voxelMounted: false,
    voxelCount: 0,
    fps: 60,
  });

  const [autoRotateUi, setAutoRotateUi] = useState(true);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        logarithmicDepthBuffer: true,
      });
    } catch {
      setWebglError('WebGL2 is unavailable in this browser environment.');
      return;
    }

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04060b);

    // Procedural studio environment map for metallic/crystalline voxel citadel highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Camera stays strictly at (0, 0, 0) every frame — pure 64-bit RTE origin rebasing
    const camera = new THREE.PerspectiveCamera(
      52,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.4,
      6_500_000_000
    );
    camera.position.set(0, 0, 0);

    // Warm sunlit key light + cool sky/ground HemisphereLight contrast
    const sunDirection = SUN_DIR_DEFAULT.clone();
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.copy(sunDirection).multiplyScalar(1000);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x7cb3ff, 0x161f32, 0.85);
    scene.add(hemiLight);

    // Procedural deep-space starfield uniformly scattered on the celestial sphere
    const starCount = 2200;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const hashUnit = (seed: number) => {
      let x = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
      x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
      x = x ^ (x >>> 16);
      return (x >>> 0) / 4294967296;
    };
    for (let i = 0; i < starCount; i++) {
      const u = hashUnit(i * 3 + 11) * 2 - 1;
      const theta = hashUnit(i * 3 + 29) * Math.PI * 2;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const r = 4_800_000_000;
      starPositions[i * 3] = s * Math.cos(theta) * r;
      starPositions[i * 3 + 1] = u * r;
      starPositions[i * 3 + 2] = s * Math.sin(theta) * r;

      const temp = hashUnit(i * 3 + 47);
      const brightness = 0.45 + hashUnit(i * 3 + 71) * 0.5;
      starColors[i * 3] = temp < 0.25 ? brightness : brightness * 0.88;
      starColors[i * 3 + 1] = brightness * 0.93;
      starColors[i * 3 + 2] = temp > 0.65 ? brightness : brightness * 0.82;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      vertexColors: true,
      size: 1.6,
      sizeAttenuation: false,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    starField.frustumCulled = false;
    scene.add(starField);

    // Core Engine Subsystems
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const quadtree = new PlanetQuadtreeManager(sunDirection, maxAniso);
    scene.add(quadtree.planetGroup);

    const atmosphere = new AtmospherePass(sunDirection);
    scene.add(atmosphere.mesh);

    const voxelBridge = new VoxelChunkBridge();
    voxelBridgeRef.current = voxelBridge;
    scene.add(voxelBridge.group);

    // Context Loss & Restore Safety
    const dom = renderer.domElement;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL2 rendering context was lost. Attempting recovery...');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    // Pointer, Wheel & Keyboard Controls
    const onPointerDown = (e: PointerEvent) => {
      const st = camStateRef.current;
      st.isDragging = true;
      st.autoRotate = false;
      setAutoRotateUi(false);
      st.lastPointerX = e.clientX;
      st.lastPointerY = e.clientY;
      dom.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const st = camStateRef.current;
      if (!st.isDragging) return;
      const dx = e.clientX - st.lastPointerX;
      const dy = e.clientY - st.lastPointerY;
      st.lastPointerX = e.clientX;
      st.lastPointerY = e.clientY;

      const angularScale = Math.min(0.28, (st.altitudeM / PLANET_RADIUS_M) * 0.26);
      st.lonDeg = ((st.lonDeg - dx * angularScale + 540) % 360) - 180;
      st.latDeg = Math.max(-88.5, Math.min(88.5, st.latDeg + dy * angularScale));
    };

    const onPointerUp = (e: PointerEvent) => {
      camStateRef.current.isDragging = false;
      if (dom.hasPointerCapture(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const st = camStateRef.current;
      const zoomFactor = Math.exp(e.deltaY * 0.0014);
      st.targetAltitudeM = Math.max(
        MIN_CAMERA_ALTITUDE_M,
        Math.min(MAX_CAMERA_ALTITUDE_M, st.targetAltitudeM * zoomFactor)
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'h') {
        setControlsCollapsed((prev) => !prev);
        return;
      }
      camStateRef.current.keysDown.add(key);
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        camStateRef.current.autoRotate = false;
        setAutoRotateUi(false);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      camStateRef.current.keysDown.delete(e.key.toLowerCase());
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    // Main Render Loop with Software-WebGL `afterDraw()` pacing
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let fpsFrames = 0;
    let fpsAccumulator = 0;
    let currentFps = 60;
    let hudTimer = 0;
    const startTime = lastTime;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(0.12, Math.max(0.001, rawDt));
      lastTime = now;
      const elapsedSec = (now - startTime) / 1000;

      fpsFrames++;
      fpsAccumulator += rawDt;
      if (fpsAccumulator >= 0.5) {
        currentFps = Math.max(1, Math.round(fpsFrames / fpsAccumulator));
        fpsFrames = 0;
        fpsAccumulator = 0;
      }

      const st = camStateRef.current;

      // Keyboard WASD / Arrow navigation & +/- zoom
      if (st.keysDown.size > 0) {
        const moveDeg = Math.min(18, (st.altitudeM / PLANET_RADIUS_M) * 32) * dt;
        if (st.keysDown.has('w') || st.keysDown.has('arrowup')) {
          st.latDeg = Math.min(88.5, st.latDeg + moveDeg);
        }
        if (st.keysDown.has('s') || st.keysDown.has('arrowdown')) {
          st.latDeg = Math.max(-88.5, st.latDeg - moveDeg);
        }
        if (st.keysDown.has('d') || st.keysDown.has('arrowright')) {
          st.lonDeg = ((st.lonDeg + moveDeg + 540) % 360) - 180;
        }
        if (st.keysDown.has('a') || st.keysDown.has('arrowleft')) {
          st.lonDeg = ((st.lonDeg - moveDeg + 540) % 360) - 180;
        }
        if (st.keysDown.has('=') || st.keysDown.has('+')) {
          st.targetAltitudeM = Math.max(
            MIN_CAMERA_ALTITUDE_M,
            st.targetAltitudeM * Math.exp(-2.2 * dt)
          );
        }
        if (st.keysDown.has('-') || st.keysDown.has('_')) {
          st.targetAltitudeM = Math.min(
            MAX_CAMERA_ALTITUDE_M,
            st.targetAltitudeM * Math.exp(2.2 * dt)
          );
        }
      }

      if (st.autoRotate && st.altitudeM > 500_000) {
        st.lonDeg = ((st.lonDeg + dt * 2.0 + 540) % 360) - 180;
      }

      // Smooth frame-rate-independent logarithmic altitude interpolation across 9 orders of magnitude
      const logCur = Math.log(st.altitudeM);
      const logTgt = Math.log(st.targetAltitudeM);
      const blend = 1 - Math.exp(-8.5 * dt);
      st.altitudeM = Math.exp(logCur + (logTgt - logCur) * blend);
      if (Math.abs(logTgt - logCur) < 0.002) {
        st.altitudeM = st.targetAltitudeM;
      }

      // Exact terrain elevation directly underneath the camera (evaluated at MAX_QUADTREE_DEPTH
      // so camera altitude matches SurfaceAnchorFrame & deep leaf patches seamlessly)
      const subCamDir = latLonToUnitSphere(st.latDeg, st.lonDeg);
      const subSample = sampleBrbgwSphere(
        subCamDir.x,
        subCamDir.y,
        subCamDir.z,
        MAX_QUADTREE_DEPTH
      );

      // Exact 64-bit global camera position in meters
      const camRadiusM = PLANET_RADIUS_M + subSample.elevationMeters + st.altitudeM;
      const cameraPosDouble: DoubleVec3 = subCamDir.scale(camRadiusM);

      // Camera orientation at RTE origin (0,0,0):
      // Nadir downward in orbit, pitching smoothly toward the North horizon near surface
      _upVec.set(subCamDir.x, subCamDir.y, subCamDir.z).normalize();
      if (Math.abs(_upVec.y) > 0.99) {
        _refAxis.set(1, 0, 0);
      } else {
        _refAxis.set(0, 1, 0);
      }
      _eastVec.crossVectors(_upVec, _refAxis).normalize();
      _northVec.crossVectors(_eastVec, _upVec).normalize();

      const surfacePitchBlend =
        1.0 - THREE.MathUtils.smoothstep(Math.log10(st.altitudeM), 1.0, 4.4);
      const pitchRad = THREE.MathUtils.degToRad(surfacePitchBlend * 52);

      _lookDir
        .copy(_upVec)
        .multiplyScalar(-Math.cos(pitchRad))
        .addScaledVector(_northVec, Math.sin(pitchRad))
        .normalize();

      _camUp
        .copy(_northVec)
        .multiplyScalar(Math.cos(pitchRad))
        .addScaledVector(_upVec, Math.sin(pitchRad))
        .normalize();

      _rotMatrix.lookAt(_zeroVec, _lookDir, _camUp);
      camera.quaternion.setFromRotationMatrix(_rotMatrix);
      camera.position.set(0, 0, 0);

      // Update subsystems
      quadtree.update(
        camera,
        cameraPosDouble,
        st.altitudeM,
        container.clientHeight,
        elapsedSec
      );
      atmosphere.update(cameraPosDouble, st.altitudeM, sunDirection);
      voxelBridge.update(
        cameraPosDouble,
        st.altitudeM,
        st.latDeg,
        st.lonDeg,
        elapsedSec
      );

      renderer.render(scene, camera);

      // Throttle React HUD updates to <= 10 Hz
      hudTimer += rawDt;
      if (hudTimer >= 0.12) {
        hudTimer = 0;
        const q = quadtree.stats;
        setTelemetry({
          altitudeM: st.altitudeM,
          latDeg: st.latDeg,
          lonDeg: st.lonDeg,
          activeLeaves: q.activeLeafCount,
          cachedTiles: q.cachedTileCount,
          pendingJobs: q.pendingJobs,
          maxDepth: q.maxActiveDepth,
          metersPerPx: q.effectiveMetersPerPx,
          pxPerKm2: q.effectivePxPerKm2,
          brbgwBand: subSample.primaryBand,
          brbgwWeights: subSample.weights,
          voxelMounted: voxelBridge.isMounted,
          voxelCount: voxelBridge.activeVoxelCount,
          fps: currentFps,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);

      quadtree.dispose();
      atmosphere.dispose();
      voxelBridge.dispose();
      voxelBridgeRef.current = null;
      envTarget.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  const currentBandMeta = BRBGW_PALETTE[telemetry.brbgwBand];
  const densityTargetMet = telemetry.pxPerKm2 >= TARGET_PX_PER_KM2;
  const logSliderValue = Math.log10(
    Math.max(
      MIN_CAMERA_ALTITUDE_M,
      Math.min(MAX_CAMERA_ALTITUDE_M, telemetry.altitudeM)
    )
  );

  const jumpToBookmark = (bm: RealmBookmark, targetAltM: number) => {
    const st = camStateRef.current;
    st.autoRotate = false;
    setAutoRotateUi(false);
    st.latDeg = bm.lat;
    st.lonDeg = bm.lon;
    st.targetAltitudeM = targetAltM;
  };

  const setPresetAltitude = (altM: number) => {
    camStateRef.current.targetAltitudeM = altM;
  };

  const handleToggleSpin = () => {
    const next = !camStateRef.current.autoRotate;
    camStateRef.current.autoRotate = next;
    setAutoRotateUi(next);
  };

  const handleDropSiegeBlock = () => {
    const bridge = voxelBridgeRef.current;
    if (!bridge || !bridge.activeFrame) return;
    const idx = siegeBlockIndexRef.current++;
    const x = 13 + (idx % 6);
    const z = 5 + (Math.floor(idx / 6) % 3);
    const y = 4 + Math.floor(idx / 18) * 1;
    bridge.applyDeltaMutation({
      sectorLat: bridge.activeFrame.latDeg,
      sectorLon: bridge.activeFrame.lonDeg,
      localX: Math.min(VOXEL_CHUNK_SIZE - 1, x),
      localY: Math.min(VOXEL_CHUNK_SIZE - 1, y),
      localZ: Math.min(VOXEL_CHUNK_SIZE - 1, z),
      materialId: BrbgwBand.RED + 1,
      timestampMs: Date.now(),
    });
  };

  return (
    <div
      data-testid="planet-viewport"
      data-altitude-m={Math.round(telemetry.altitudeM)}
      data-lod-depth={telemetry.maxDepth}
      data-px-per-km2={Math.round(telemetry.pxPerKm2)}
      data-brbgw-band={currentBandMeta.shortName}
      data-voxel-mounted={telemetry.voxelMounted ? 'true' : 'false'}
      data-cached-tiles={telemetry.cachedTiles}
      className="relative w-full h-full overflow-hidden bg-[#04060b] text-slate-100"
    >
      {/* Dedicated WebGL2 Canvas Mount (isolated from React HUD re-renders) */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* WebGL2 Graceful Fallback */}
      {webglError && (
        <div
          role="alert"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#05070c]/95 p-6"
        >
          <div className="max-w-md rounded-xl border border-slate-700 bg-[#0c1220] p-6 text-center">
            <h2 className="text-base font-semibold text-white">
              WebGL2 Viewport Unavailable
            </h2>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* Top-Left Compact Planetary Telemetry HUD (Solid alpha surface, zero backdrop-blur) */}
      <aside
        aria-label="Planetary telemetry"
        className="fixed top-4 left-4 z-20 w-[332px] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-700/60 bg-[#090d16]/92 shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80">
          <div className="min-w-0">
            <h1 className="text-sm font-semibold tracking-tight text-white truncate">
              Primordial Planet Engine
            </h1>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 font-mono tabular-nums">
              <span>R = {PLANET_RADIUS_KM.toLocaleString()} km</span>
              <span aria-hidden="true">·</span>
              <span>{telemetry.fps} FPS</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            aria-label={hudCollapsed ? 'Expand telemetry panel' : 'Collapse telemetry panel'}
            aria-expanded={!hudCollapsed}
            className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/90 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            {hudCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>

        {!hudCollapsed && (
          <div className="p-4 space-y-3.5 text-xs">
            {/* Primary Altitude & 64-bit Coordinates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[11px] font-medium text-slate-400">
                  Camera Altitude
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                  {formatAltitude(telemetry.altitudeM)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-400">
                  64-bit Coordinates
                </div>
                <div className="mt-1 font-mono text-[11px] font-medium text-slate-200 tabular-nums">
                  {telemetry.latDeg.toFixed(4)}°, {telemetry.lonDeg.toFixed(4)}°
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-3 grid grid-cols-2 gap-4">
              <div>
                <div className="text-[11px] font-medium text-slate-400">
                  Quadtree & LRU Cache
                </div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-slate-100 tabular-nums">
                  {telemetry.activeLeaves} leaves · {telemetry.cachedTiles}/{MAX_ACTIVE_TILES}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                  LOD {telemetry.maxDepth}/{MAX_QUADTREE_DEPTH} · Queue {telemetry.pendingJobs}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-400">
                  Surface Density
                </div>
                <div
                  className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                    densityTargetMet ? 'text-emerald-400' : 'text-sky-300'
                  }`}
                >
                  {formatDensity(telemetry.pxPerKm2)}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                  {telemetry.metersPerPx < 100
                    ? `${telemetry.metersPerPx.toFixed(2)} m/px`
                    : `${Math.round(telemetry.metersPerPx / 1000).toLocaleString()} km/px`}
                  {densityTargetMet ? ' · 36k+ Met' : ` · ≤${TARGET_METERS_PER_PX.toFixed(1)}m`}
                </div>
              </div>
            </div>

            {/* Active BRBGW Realm Classification */}
            <div className="border-t border-slate-800/80 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-400">
                  BRBGW Realm Band · ID {currentBandMeta.id}
                </span>
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-xs border border-white/30"
                  style={{ backgroundColor: currentBandMeta.hex }}
                />
              </div>
              <div className="mt-1 text-sm font-semibold text-white">
                {currentBandMeta.token} {currentBandMeta.name}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400 leading-relaxed">
                {currentBandMeta.realmRole}
              </p>

              {/* Continuous 5-Band Spherical Weight Bar */}
              <div
                aria-label="BRBGW spherical band weights"
                className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-900"
              >
                {BRBGW_BAND_LIST.map((band, i) => (
                  <div
                    key={band.id}
                    style={{
                      width: `${Math.max(0, telemetry.brbgwWeights[i] * 100)}%`,
                      backgroundColor: band.hex,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* 32x32x32 Voxel Bridge Status */}
            <div className="border-t border-slate-800/80 pt-2.5 flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-400">32³ Voxel Bridge</span>
              {telemetry.voxelMounted ? (
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  Mounted · {telemetry.voxelCount.toLocaleString()} blocks
                </span>
              ) : (
                <span className="font-mono text-slate-400">
                  Orbital · &lt; 2.5 km to mount
                </span>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Collapsible Unified Bottom Control Dock (Zero Center-Viewport Occlusion) */}
      <div className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2 w-[900px] max-w-[calc(100vw-1.5rem)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          aria-label={controlsCollapsed ? 'Show planetary controls' : 'Hide planetary controls'}
          aria-expanded={!controlsCollapsed}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-[#090d16]/92 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          {controlsCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!controlsCollapsed && (
          <section
            aria-label="Planetary navigation and BRBGW realm controls"
            className="w-full rounded-xl border border-slate-700/60 bg-[#090d16]/94 p-3.5 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              {/* 5 Canonical BRBGW Realm Quick-Dive Selectors */}
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Jump to BRBGW realm">
                {bookmarksRef.current.map((bm) => {
                  const isActive = telemetry.brbgwBand === bm.band;
                  return (
                    <button
                      key={bm.band}
                      type="button"
                      onClick={() => jumpToBookmark(bm, 160)}
                      aria-label={`Jump to ${bm.shortName} realm surface`}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'border-sky-400/70 bg-slate-800 text-white'
                          : 'border-slate-700/70 bg-slate-900/90 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 rounded-xs border border-white/30 shrink-0"
                        style={{ backgroundColor: bm.hex }}
                      />
                      <span>{bm.shortName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Camera Altitude Presets & Actions */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPresetAltitude(2_500_000_000)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-slate-800 hover:text-sky-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>2.5M km Orbit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPresetAltitude(45)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>45 m Voxel Citadel</span>
                </button>
                {telemetry.voxelMounted && (
                  <button
                    type="button"
                    onClick={handleDropSiegeBlock}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/15 px-2.5 py-1.5 text-xs font-medium text-red-200 hover:bg-red-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Place Siege Block</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleSpin}
                  aria-pressed={autoRotateUi}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {autoRotateUi ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{autoRotateUi ? 'Pause Spin' : 'Auto-Spin'}</span>
                </button>
              </div>
            </div>

            {/* Continuous Logarithmic Altitude Slider (1 m Surface <-> 2,500,000 km Orbit) */}
            <div className="mt-3 flex items-center gap-3 text-xs">
              <label
                htmlFor="planetary-altitude-slider"
                className="font-mono text-[11px] font-medium text-emerald-400 whitespace-nowrap"
              >
                1 m Surface
              </label>
              <input
                id="planetary-altitude-slider"
                type="range"
                aria-label="Logarithmic camera altitude from 1 meter to 2,500,000 kilometers"
                min={LOG_MIN_ALT}
                max={LOG_MAX_ALT}
                step={0.01}
                value={logSliderValue}
                onChange={(e) => {
                  camStateRef.current.targetAltitudeM = Math.pow(
                    10,
                    parseFloat(e.target.value)
                  );
                }}
                className="altitude-slider w-full cursor-pointer"
              />
              <span className="font-mono text-[11px] font-medium text-sky-400 whitespace-nowrap">
                2,500,000 km Orbit
              </span>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
