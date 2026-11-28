import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  varying vec2 vUv;
  varying vec3 vSphereNormal;
  varying vec3 vRelPos;

  void main() {
    vUv = uv;
    vSphereNormal = normalize(normal);

    // modelMatrix holds CPU 64-bit RTE-rebased (patchCenterDouble - cameraPosDouble)
    vec4 worldRelPos = modelMatrix * vec4(position, 1.0);
    vRelPos = worldRelPos.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldRelPos;
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform sampler2D uAlbedoMap;
  uniform sampler2D uNormalMap;
  uniform vec3 uSunDirection;
  uniform float uTime;
  uniform float uCameraAltitudeM;

  varying vec2 vUv;
  varying vec3 vSphereNormal;
  varying vec3 vRelPos;

  // Seamless cotangent-frame normal perturbation (zero cube-face tangent seams)
  vec3 perturbSphereNormal(vec3 N, vec3 p, vec2 uv, vec3 mapN) {
    vec3 dp1 = dFdx(p);
    vec3 dp2 = dFdy(p);
    vec2 duv1 = dFdx(uv);
    vec2 duv2 = dFdy(uv);

    vec3 dp2perp = cross(dp2, N);
    vec3 dp1perp = cross(N, dp1);
    vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
    vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;

    float invmax = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-8);
    mat3 TBN = mat3(T * invmax, B * invmax, N);
    return normalize(TBN * mapN);
  }

  void main() {
    vec4 albedoSample = texture2D(uAlbedoMap, vUv);
    vec4 normalSample = texture2D(uNormalMap, vUv);

    // RGB is linearized via SRGBColorSpace; alpha remains linear with BRBGW band ID (0..4)
    vec3 baseColor = albedoSample.rgb;
    int bandId = int(floor(albedoSample.a * 5.0 + 0.5));

    vec3 mapNormal = normalSample.xyz * 2.0 - 1.0;
    float heightAO = mix(0.72, 1.16, normalSample.a);

    vec3 N_sphere = normalize(vSphereNormal);
    vec3 V = normalize(-vRelPos);
    vec3 L = normalize(uSunDirection);
    vec3 N = perturbSphereNormal(N_sphere, vRelPos, vUv, mapNormal);

    float ndotl = max(dot(N, L), 0.0);
    float macroNdotL = max(dot(N_sphere, L), 0.0);
    float twilight = smoothstep(-0.22, 0.16, dot(N_sphere, L));

    vec3 H = normalize(L + V);
    float ndoth = max(dot(N, H), 0.0);
    float fresnel = pow(1.0 - max(dot(N_sphere, V), 0.0), 3.2);

    // Band-specific PBR-inspired response across the 5 canonical BRBGW Realms
    vec3 emissive = vec3(0.0);
    float specPower = 18.0;
    float specStrength = 0.08;

    if (bandId == 0) {
      // Black: ShadowRealm-3D Ascendant Void (deep obsidian diffuse, subtle violet-slate rim)
      baseColor *= 0.82;
      specPower = 52.0;
      specStrength = 0.24;
      emissive = vec3(0.025, 0.012, 0.055) * fresnel;
    } else if (bandId == 1) {
      // Red: Primordial Magma & Crimson Heaven (warm tectonic glow)
      float pulse = 0.78 + 0.22 * sin(uTime * 2.0 + vUv.x * 10.0 + vUv.y * 10.0);
      emissive = vec3(0.72, 0.07, 0.04) * (0.42 * pulse);
      specPower = 24.0;
      specStrength = 0.16;
    } else if (bandId == 2) {
      // Blue: Astral Ocean / Spirit Sea (crisp solar specular water glint)
      specPower = 92.0;
      specStrength = 0.70;
    } else if (bandId == 3) {
      // Green: Verdant Earth / Voxel Plains (subtle voxel parcel grid under 5 km altitude)
      specPower = 12.0;
      specStrength = 0.05;
      float voxelGridBlend = 1.0 - smoothstep(350.0, 5000.0, uCameraAltitudeM);
      vec2 grid = abs(fract(vUv * 64.0 - 0.5) - 0.5) / (fwidth(vUv * 64.0) + 1e-5);
      float line = 1.0 - min(min(grid.x, grid.y), 1.0);
      baseColor = mix(baseColor, baseColor * 1.24, line * 0.24 * voxelGridBlend);
    } else {
      // White: Celestial / Earth-Heaven Aether Peaks
      specPower = 38.0;
      specStrength = 0.34;
      emissive = vec3(0.04, 0.06, 0.10) * fresnel;
    }

    // Warm sunlit diffuse + cool hemisphere sky fill for orbital night-side legibility
    vec3 skyFill = mix(vec3(0.025, 0.04, 0.085), vec3(0.08, 0.12, 0.20), twilight);
    vec3 ambient = baseColor * skyFill * heightAO;
    vec3 sunColor = vec3(1.18, 1.12, 1.02);
    vec3 diffuse = baseColor * sunColor * (ndotl * 1.35) * heightAO;
    vec3 specular = vec3(1.0, 0.96, 0.88) * pow(ndoth, specPower) * specStrength * macroNdotL;

    // Subtle Rayleigh orbital limb haze (Earth-Heaven atmospheric horizon)
    vec3 horizonColor = mix(vec3(0.04, 0.16, 0.55), vec3(0.42, 0.68, 1.0), twilight);
    float limbHaze = fresnel * (0.38 * twilight + 0.07);

    vec3 finalColor = ambient + (diffuse + specular) * twilight + emissive;
    finalColor = mix(finalColor, horizonColor, clamp(limbHaze, 0.0, 0.58));

    gl_FragColor = vec4(finalColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <logdepthbuf_fragment>
  }
`;

export function createPlanetPatchMaterial(
  albedoMap: THREE.DataTexture,
  normalMap: THREE.DataTexture,
  sunDirection: THREE.Vector3
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      uAlbedoMap: { value: albedoMap },
      uNormalMap: { value: normalMap },
      uSunDirection: { value: sunDirection.clone() },
      uTime: { value: 0 },
      uCameraAltitudeM: { value: 2_500_000_000 },
    },
    side: THREE.FrontSide,
    depthWrite: true,
    depthTest: true,
  });
}
