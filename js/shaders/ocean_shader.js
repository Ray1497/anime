(function () {
  window.AnimeFilm = window.AnimeFilm || {};

  function createOceanMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(-0.7, 0.3, 0.6).normalize() },
        uMoonDir: { value: new THREE.Vector3(-0.4, 0.45, 0.8).normalize() },
        uSeaDeep: { value: new THREE.Color("#145388") },
        uSeaShallow: { value: new THREE.Color("#2f9db8") },
        uSeaGlint: { value: new THREE.Color("#fff0c4") },
        uHorizon: { value: new THREE.Color("#ffe2bd") },
        uZenith: { value: new THREE.Color("#2566b8") },
        uSunGlow: { value: new THREE.Color("#ffbe76") },
        uFogColor: { value: new THREE.Color("#ffdcb8") },
        uFogDensity: { value: 0.0038 },
        uStars: { value: 0.0 },
        uMoon: { value: 0.0 },
        uLighthousePos: { value: new THREE.Vector3(-92, 34, 158) },
        uBeamAngle: { value: 0.0 },
        uBeamStrength: { value: 0.0 },
        uTrainX: { value: 200.0 },
        uTrainGlow: { value: 0.0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec3 vNormal;

        float wave(vec2 p, vec2 dir, float freq, float speed, float amp) {
          return sin(dot(p, dir) * freq + uTime * speed) * amp;
        }

        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec2 p = wp.xz;

          // Multi-directional gentle coastal swells
          float h = 0.0;
          h += wave(p, normalize(vec2(0.18, -0.98)), 0.22, 1.15, 0.24);
          h += wave(p, normalize(vec2(-0.55, -0.83)), 0.37, 1.55, 0.14);
          h += wave(p, normalize(vec2(0.72, -0.69)), 0.61, 1.92, 0.07);
          h += wave(p, normalize(vec2(-0.15, 0.98)), 0.88, 2.35, 0.04);

          // Dampen height slightly very close to the seawall so waves lap gracefully
          float shore = smoothstep(0.0, 12.0, wp.z);
          wp.y += h * (0.45 + 0.55 * shore);

          // Approximate analytic normal from partial derivatives
          float eps = 0.45;
          float hx = wave(p + vec2(eps, 0.0), normalize(vec2(0.18, -0.98)), 0.22, 1.15, 0.24)
                   + wave(p + vec2(eps, 0.0), normalize(vec2(-0.55, -0.83)), 0.37, 1.55, 0.14);
          float hz = wave(p + vec2(0.0, eps), normalize(vec2(0.18, -0.98)), 0.22, 1.15, 0.24)
                   + wave(p + vec2(0.0, eps), normalize(vec2(-0.55, -0.83)), 0.37, 1.55, 0.14);
          float hBase = wave(p, normalize(vec2(0.18, -0.98)), 0.22, 1.15, 0.24)
                      + wave(p, normalize(vec2(-0.55, -0.83)), 0.37, 1.55, 0.14);

          vec3 n = normalize(vec3((hBase - hx) / eps, 1.0, (hBase - hz) / eps));
          vWorldPos = wp.xyz;
          vNormal = n;

          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        precision highp float;

        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform vec3 uSeaDeep;
        uniform vec3 uSeaShallow;
        uniform vec3 uSeaGlint;
        uniform vec3 uHorizon;
        uniform vec3 uZenith;
        uniform vec3 uSunGlow;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uStars;
        uniform float uMoon;
        uniform vec3 uLighthousePos;
        uniform float uBeamAngle;
        uniform float uBeamStrength;
        uniform float uTrainX;
        uniform float uTrainGlow;

        varying vec3 vWorldPos;
        varying vec3 vNormal;

        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec2 p = vWorldPos.xz;

          // Fine animated anime ripple normal perturbation
          float r1 = noise2(p * 0.42 + vec2(uTime * 0.25, -uTime * 0.32));
          float r2 = noise2(p * 1.15 + vec2(-uTime * 0.48, uTime * 0.22));
          float r3 = noise2(p * 2.40 + vec2(uTime * 0.65, -uTime * 0.55));
          vec3 ripple = vec3((r1 - 0.5) * 0.16 + (r2 - 0.5) * 0.12 + (r3 - 0.5) * 0.08, 0.0,
                             (r2 - 0.5) * 0.15 + (r3 - 0.5) * 0.10);
          vec3 N = normalize(vNormal + ripple);

          // Shallow turquoise near coast & around Enoshima island
          float distCoast = smoothstep(0.0, 48.0, vWorldPos.z);
          float distIsland = length(vWorldPos.xz - uLighthousePos.xz);
          float islandShallow = 1.0 - smoothstep(14.0, 38.0, distIsland);
          vec3 waterCol = mix(uSeaShallow, uSeaDeep, clamp(distCoast - islandShallow * 0.75, 0.0, 1.0));

          // Stylized painterly wave crests (subtle two-tone anime sheen)
          float crest = smoothstep(0.55, 0.72, r1 * 0.6 + r2 * 0.4);
          waterCol += mix(uSeaShallow, uHorizon, 0.35) * crest * 0.16;

          // Sky reflection via Fresnel
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
          vec3 reflDir = reflect(-V, N);
          vec3 skyRefl = mix(uHorizon, uZenith, smoothstep(0.0, 0.58, clamp(reflDir.y, 0.0, 1.0)));
          vec3 col = mix(waterCol, skyRefl, clamp(0.16 + fresnel * 0.78, 0.0, 0.92));

          // Signature Makoto Shinkai sparkling Sun Glitter Road!
          float sunVis = smoothstep(-0.10, 0.05, uSunDir.y);
          vec3 Hsun = normalize(uSunDir + V);
          float specBroad = pow(max(dot(N, Hsun), 0.0), 28.0);
          float specSharp = pow(max(dot(N, Hsun), 0.0), 240.0);
          float sparkleMask = smoothstep(0.62, 0.86, noise2(p * 1.65 + vec2(uTime * 1.1, -uTime * 0.7)));
          col += uSunGlow * specBroad * 0.85 * sunVis;
          col += uSeaGlint * (specSharp * 2.2 + specBroad * sparkleMask * 1.35) * sunVis;

          // Moon silver shimmer path at night
          if (uMoon > 0.02) {
            vec3 Hmoon = normalize(uMoonDir + V);
            float mBroad = pow(max(dot(N, Hmoon), 0.0), 42.0);
            float mSharp = pow(max(dot(N, Hmoon), 0.0), 280.0);
            col += vec3(0.62, 0.78, 1.0) * (mBroad * 0.6 + mSharp * 1.9 + mBroad * sparkleMask * 0.9) * uMoon;
          }

          // Hero glowing train reflection ribbon shimmering across dark water!
          if (uTrainGlow > 0.01) {
            float dxTrain = abs(vWorldPos.x - uTrainX);
            if (dxTrain < 14.5 && vWorldPos.z > -1.0 && vWorldPos.z < 95.0) {
              float xMask = smoothstep(14.5, 11.8, dxTrain);
              // Individual window stripes reflected softly on ripples
              float winGap = smoothstep(0.2, 0.42, abs(sin((vWorldPos.x - uTrainX) * 1.45)));
              float zFade = exp(-max(vWorldPos.z - 1.5, 0.0) * 0.042);
              float wobble = 0.68 + 0.32 * sin(vWorldPos.z * 1.6 - uTime * 3.8 + r2 * 6.0);
              col += vec3(1.0, 0.78, 0.44) * xMask * winGap * zFade * wobble * uTrainGlow * 0.75;
            }
          }

          // Rotating Lighthouse sweep gleam across the bay surface
          if (uBeamStrength > 0.02) {
            vec2 fromLH = vWorldPos.xz - uLighthousePos.xz;
            float lhDist = length(fromLH);
            vec2 bDir = vec2(cos(uBeamAngle), sin(uBeamAngle));
            float align = max(dot(normalize(fromLH + 1e-4), bDir), 0.0);
            float sweep = pow(align, 26.0) * exp(-lhDist * 0.008) * smoothstep(8.0, 22.0, lhDist);
            col += vec3(1.0, 0.94, 0.72) * sweep * uBeamStrength * 0.65;
          }

          // Delicate coastal white shoreline foam bands near seawall & island
          float shoreWave = sin(vWorldPos.z * 0.85 - uTime * 1.85 + r1 * 4.2);
          float foam1 = (1.0 - smoothstep(0.0, 5.5, vWorldPos.z)) * smoothstep(0.28, 0.68, shoreWave + r2 * 0.45);
          float foam2 = (1.0 - smoothstep(0.0, 14.0, vWorldPos.z)) * smoothstep(0.76, 0.94, shoreWave + r2 * 0.25) * 0.45;
          float islandFoam = (1.0 - smoothstep(14.0, 22.0, distIsland)) * smoothstep(0.35, 0.75, sin(distIsland * 1.2 - uTime * 2.0 + r1 * 3.0));
          vec3 foamCol = mix(vec3(0.95, 0.97, 1.0), uHorizon, 0.35);
          col = mix(col, foamCol, clamp(foam1 + foam2 + islandFoam * 0.75, 0.0, 0.85));

          // Exponential atmospheric aerial perspective fog matching sky horizon
          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 1.32));
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  window.AnimeFilm.Shaders = window.AnimeFilm.Shaders || {};
  window.AnimeFilm.Shaders.createOceanMaterial = createOceanMaterial;
})();
