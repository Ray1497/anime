(function () {
  window.AnimeFilm = window.AnimeFilm || {};

  // Registry so every toon material updates automatically with time-of-day lighting
  const toonMaterials = [];

  function createSharedUniforms() {
    return {
      uTime: { value: 0 },
      uKeyDir: { value: new THREE.Vector3(-0.6, 0.5, 0.5).normalize() },
      uKeyColor: { value: new THREE.Color("#fff0d6") },
      uShadowTint: { value: new THREE.Color("#5a6b9e") },
      uRimColor: { value: new THREE.Color("#ffe4b5") },
      uFogColor: { value: new THREE.Color("#ffdcb8") },
      uFogDensity: { value: 0.0038 },
      uHemiSky: { value: new THREE.Color("#8cc4ff") },
      uHemiGround: { value: new THREE.Color("#68627a") },
      uHemiStrength: { value: 0.45 },
    };
  }

  const shared = createSharedUniforms();

  // Create stylized 3-band anime NPR ShaderMaterial (with cool shadow tint + warm rim + fog)
  function createToonMaterial(opts) {
    const o = opts || {};
    const mat = new THREE.ShaderMaterial({
      side: o.side !== undefined ? o.side : THREE.FrontSide,
      transparent: !!o.transparent,
      depthWrite: o.depthWrite !== undefined ? o.depthWrite : !o.transparent,
      uniforms: {
        uTime: shared.uTime,
        uKeyDir: shared.uKeyDir,
        uKeyColor: shared.uKeyColor,
        uShadowTint: shared.uShadowTint,
        uRimColor: shared.uRimColor,
        uFogColor: shared.uFogColor,
        uFogDensity: shared.uFogDensity,
        uHemiSky: shared.uHemiSky,
        uHemiGround: shared.uHemiGround,
        uHemiStrength: shared.uHemiStrength,

        uColor: { value: new THREE.Color(o.color || "#ffffff") },
        uMap: { value: o.map || null },
        uHasMap: { value: o.map ? 1.0 : 0.0 },
        uEmissive: { value: new THREE.Color(o.emissive || "#000000") },
        uEmissiveStrength: { value: o.emissiveIntensity !== undefined ? o.emissiveIntensity : 0.0 },
        uEmissiveUseMap: { value: o.emissiveUseMap ? 1.0 : 0.0 },
        uRimStrength: { value: o.rimStrength !== undefined ? o.rimStrength : 0.48 },
        uSpecStrength: { value: o.specStrength !== undefined ? o.specStrength : 0.0 },
        uSpecPower: { value: o.specPower !== undefined ? o.specPower : 36.0 },
        uSwayAmp: { value: o.swayAmp !== undefined ? o.swayAmp : 0.0 },
        uSwayFreq: { value: o.swayFreq !== undefined ? o.swayFreq : 1.8 },
        uOpacity: { value: o.opacity !== undefined ? o.opacity : 1.0 },
        uSoftToon: { value: o.softToon !== undefined ? o.softToon : 0.12 },
        uShadowBoost: { value: o.shadowBoost !== undefined ? o.shadowBoost : 0.56 },
        uFogScale: { value: o.fogScale !== undefined ? o.fogScale : 1.0 },
        uUseVertexColor: { value: o.vertexColors ? 1.0 : 0.0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uSwayAmp;
        uniform float uSwayFreq;
        uniform float uUseVertexColor;

        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        varying vec3 vColor;

        void main() {
          vUv = uv;
          #ifdef USE_COLOR
            vColor = color;
          #else
            vColor = vec3(1.0);
          #endif

          vec3 pos = position;
          if (uSwayAmp > 0.0001) {
            float swayWeight = clamp(uv.y, 0.0, 1.0);
            float phase = dot(position.xz, vec2(0.45, 0.35)) + uTime * uSwayFreq;
            #ifdef USE_INSTANCING
              vec4 iw = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
              phase += iw.x * 0.25 + iw.z * 0.31;
            #endif
            pos.x += sin(phase) * uSwayAmp * swayWeight;
            pos.z += cos(phase * 0.8) * uSwayAmp * 0.55 * swayWeight;
          }

          vec4 wp;
          vec3 nW;
          #ifdef USE_INSTANCING
            wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
            nW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          #else
            wp = modelMatrix * vec4(pos, 1.0);
            nW = normalize(mat3(modelMatrix) * normal);
          #endif

          vWorldPos = wp.xyz;
          vNormalW = nW;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        precision highp float;

        uniform vec3 uKeyDir;
        uniform vec3 uKeyColor;
        uniform vec3 uShadowTint;
        uniform vec3 uRimColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uHemiSky;
        uniform vec3 uHemiGround;
        uniform float uHemiStrength;

        uniform vec3 uColor;
        uniform sampler2D uMap;
        uniform float uHasMap;
        uniform vec3 uEmissive;
        uniform float uEmissiveStrength;
        uniform float uEmissiveUseMap;
        uniform float uRimStrength;
        uniform float uSpecStrength;
        uniform float uSpecPower;
        uniform float uOpacity;
        uniform float uSoftToon;
        uniform float uShadowBoost;
        uniform float uFogScale;
        uniform float uUseVertexColor;

        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        varying vec3 vColor;

        void main() {
          vec3 N = normalize(vNormalW + 1e-6);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uKeyDir + 1e-6);

          vec3 texCol = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : vec3(1.0);
          vec3 albedo = uColor * texCol * mix(vec3(1.0), vColor, uUseVertexColor);

          // Anime 3-band stylized N.L ramp with painterly softness
          float ndl = dot(N, L);
          float band1 = smoothstep(-0.08 - uSoftToon, 0.06 + uSoftToon, ndl);
          float band2 = smoothstep(0.45 - uSoftToon, 0.58 + uSoftToon, ndl);
          float lightBand = band1 * 0.62 + band2 * 0.38;

          // Rich cool violet/cobalt shadow tint (never dull gray)
          vec3 hemi = mix(uHemiGround, uHemiSky, N.y * 0.5 + 0.5) * uHemiStrength;
          vec3 shadowColor = albedo * mix(uShadowTint * 1.15, uHemiSky * 0.72, 0.25) * uShadowBoost + albedo * hemi * 0.28;
          vec3 litColor = albedo * mix(vec3(0.95), uKeyColor * 1.18, 0.72);
          vec3 col = mix(shadowColor, litColor, lightBand);

          // Crisp anime Fresnel Rim Highlight biased toward key light side
          float rimDot = 1.0 - max(dot(N, V), 0.0);
          float rimBias = smoothstep(-0.35, 0.55, dot(N, L) + 0.35);
          float rim = smoothstep(0.56, 0.78, rimDot) * rimBias * uRimStrength;
          col += uRimColor * rim * 0.72;

          // Optional crisp anime specular spot (roof ceramic, train glass, brass, wet stone)
          if (uSpecStrength > 0.001) {
            vec3 H = normalize(L + V);
            float spec = pow(max(dot(N, H), 0.0), uSpecPower);
            float animeSpec = smoothstep(0.45, 0.58, spec) * uSpecStrength;
            col += uKeyColor * animeSpec;
          }

          // Emissive contribution (lamps, vending machines, illuminated windows)
          if (uEmissiveStrength > 0.001) {
            vec3 emBase = uEmissiveUseMap > 0.5 ? texCol * uEmissive : uEmissive;
            col += emBase * uEmissiveStrength;
          }

          // Atmospheric aerial perspective fog matched dynamically to sky horizon
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity * uFogScale, 1.35));
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));

          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });

    if (o.vertexColors) {
      mat.vertexColors = true;
    }
    toonMaterials.push(mat);
    return mat;
  }

  function updateToonUniforms(atmo) {
    shared.uTime.value = atmo.t;
    shared.uKeyDir.value.copy(atmo.keyDir);
    shared.uKeyColor.value.copy(atmo.keyColor);
    shared.uShadowTint.value.copy(atmo.shadowTint);
    shared.uRimColor.value.copy(atmo.rimColor);
    shared.uFogColor.value.copy(atmo.fogColor);
    shared.uFogDensity.value = atmo.fogDensity;
    shared.uHemiSky.value.copy(atmo.hemiSky);
    shared.uHemiGround.value.copy(atmo.hemiGround);
    shared.uHemiStrength.value = atmo.hemiIntensity * 0.55;
  }

  window.AnimeFilm.Shaders = window.AnimeFilm.Shaders || {};
  window.AnimeFilm.Shaders.createToonMaterial = createToonMaterial;
  window.AnimeFilm.Shaders.updateToonUniforms = updateToonUniforms;
})();
