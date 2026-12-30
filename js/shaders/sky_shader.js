(function () {
  window.AnimeFilm = window.AnimeFilm || {};

  function createSkyMaterial() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(-0.7, 0.3, 0.6).normalize() },
        uMoonDir: { value: new THREE.Vector3(-0.4, 0.45, 0.8).normalize() },
        uZenith: { value: new THREE.Color("#2566b8") },
        uMidSky: { value: new THREE.Color("#67a8e0") },
        uHorizon: { value: new THREE.Color("#ffe2bd") },
        uCloudLit: { value: new THREE.Color("#fff7ec") },
        uCloudShade: { value: new THREE.Color("#7da2ce") },
        uCloudRim: { value: new THREE.Color("#ffe0ae") },
        uSunColor: { value: new THREE.Color("#fff0cf") },
        uSunGlow: { value: new THREE.Color("#ffbe76") },
        uStars: { value: 0.0 },
        uMoon: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        precision highp float;

        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uCloudLit;
        uniform vec3 uCloudShade;
        uniform vec3 uCloudRim;
        uniform vec3 uSunColor;
        uniform vec3 uSunGlow;
        uniform float uStars;
        uniform float uMoon;

        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
          for (int i = 0; i < 5; i++) {
            v += a * noise2(p);
            p = m * p * 2.04 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return v;
        }

        // Crisp stylized anime cumulus silhouette layer
        vec4 evalClouds(vec3 dir, vec2 scroll, float scale, float densityShift, float rimPower) {
          float elev = max(dir.y, 0.015);
          vec2 uv = dir.xz / (elev + 0.24) * scale + scroll;
          float base = fbm(uv);
          float detail = fbm(uv * 2.35 - scroll * 0.45);
          float n = base * 0.72 + detail * 0.28 + densityShift;

          // Billowing towers fade out near extreme zenith/below horizon
          float mask = smoothstep(0.50, 0.60, n);
          mask *= smoothstep(0.01, 0.14, dir.y);

          // Sample offset toward the sun for bright silver-lining + warm tops
          vec2 sunStep = uSunDir.xz * 0.14;
          float nSun = fbm(uv + sunStep) * 0.72 + detail * 0.28 + densityShift;
          float lit = clamp((n - nSun) * 3.8 + 0.55, 0.0, 1.0);
          float animeLit = smoothstep(0.18, 0.42, lit) * 0.6 + smoothstep(0.52, 0.82, lit) * 0.4;

          vec3 col = mix(uCloudShade, uCloudLit, animeLit);
          float sunDot = max(dot(dir, uSunDir), 0.0);
          float rim = pow(1.0 - mask, 2.0) * smoothstep(0.32, 0.60, n) * (0.4 + 0.9 * pow(sunDot, rimPower));
          col += uCloudRim * rim * 1.15;

          return vec4(col, mask);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // Smooth 3-stop painterly Shinkai sky gradient
          vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenith, smoothstep(0.24, 0.88, h));

          // Below horizon mirrors horizon band softly
          if (dir.y < 0.0) {
            col = mix(uHorizon, uZenith * 0.4, smoothstep(0.0, -0.35, dir.y));
          }

          // Broad Mie solar scattering halo near horizon & sun
          float sunDot = max(dot(dir, uSunDir), 0.0);
          float sunVis = smoothstep(-0.14, 0.04, uSunDir.y);
          float horizonBand = pow(1.0 - h, 3.2);
          col += uSunGlow * pow(sunDot, 4.0) * 0.42 * sunVis;
          col += uSunGlow * pow(sunDot, 22.0) * 0.65 * sunVis;
          col += uSunColor * horizonBand * pow(sunDot, 2.2) * 0.34 * sunVis;

          // Crisp anime sun disc
          float sunDisc = smoothstep(0.9985, 0.9993, sunDot) * smoothstep(-0.02, 0.015, dir.y);
          col += uSunColor * sunDisc * 3.8 * sunVis;

          // Night sky: Milky Way ribbon + twinkling multi-scale stars
          if (uStars > 0.01 && dir.y > -0.02) {
            float skyFade = smoothstep(0.02, 0.26, dir.y);
            // Tilted Milky Way band
            float mwDist = abs(dot(dir, normalize(vec3(0.55, 0.42, -0.72))));
            float mwBand = exp(-mwDist * mwDist * 18.0);
            float mwNoise = fbm(dir.xz * 4.5 / (abs(dir.y) + 0.35) + vec2(3.1, 1.4));
            col += vec3(0.26, 0.36, 0.62) * mwBand * mwNoise * 0.65 * uStars * skyFade;
            col += vec3(0.55, 0.46, 0.68) * mwBand * smoothstep(0.52, 0.85, mwNoise) * 0.25 * uStars * skyFade;

            // Starfield layers
            vec2 starUv = dir.xz / (dir.y + 0.42) * 115.0;
            vec2 cell = floor(starUv);
            vec2 f = fract(starUv) - 0.5;
            float rnd = hash21(cell);
            if (rnd > 0.968) {
              vec2 j = (vec2(hash21(cell + 1.3), hash21(cell + 7.1)) - 0.5) * 0.55;
              float d = length(f - j);
              float twinkle = 0.62 + 0.38 * sin(uTime * (1.8 + rnd * 5.0) + rnd * 62.0);
              float size = mix(0.05, 0.14, smoothstep(0.968, 1.0, rnd));
              float star = smoothstep(size, 0.0, d) * twinkle;
              vec3 sCol = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.92, 0.78), hash21(cell + 9.2));
              col += sCol * star * 1.45 * uStars * skyFade;
            }

            // Secondary fine dust stars
            vec2 starUv2 = dir.xz / (dir.y + 0.38) * 210.0 + 19.3;
            float rnd2 = hash21(floor(starUv2));
            if (rnd2 > 0.985) {
              float d2 = length(fract(starUv2) - 0.5);
              col += vec3(0.72, 0.82, 1.0) * smoothstep(0.18, 0.0, d2) * 0.65 * uStars * skyFade;
            }

            // Periodic stylized shooting stars (meteors) across starry night!
            for (int m = 0; m < 2; m++) {
              float period = m == 0 ? 7.4 : 11.2;
              float phase = fract((uTime + float(m) * 4.3) / period);
              if (phase < 0.16) {
                float p = phase / 0.16;
                float seed = floor((uTime + float(m) * 4.3) / period) + float(m) * 31.0;
                vec2 startPos = vec2(
                  mix(-0.48, 0.25, hash21(vec2(seed, 1.2))),
                  mix(0.28, 0.68, hash21(vec2(seed, 3.7)))
                );
                vec2 vel = normalize(vec2(0.82, -0.45));
                vec2 head = startPos + vel * (p * 0.48);
                vec2 screenDir = vec2(dir.x, dir.y);
                vec2 rel = screenDir - head;
                float along = dot(rel, -vel);
                float perp = abs(dot(rel, vec2(-vel.y, vel.x)));
                float tailLen = 0.22 * sin(p * 3.14159);
                if (along >= 0.0 && along < tailLen && dir.z > 0.15) {
                  float fade = (1.0 - along / max(tailLen, 0.001));
                  float streak = exp(-perp * 520.0) * pow(fade, 1.8) * sin(p * 3.14159);
                  vec3 mCol = mix(vec3(0.55, 0.85, 1.0), vec3(1.0, 0.96, 0.9), fade);
                  col += mCol * streak * 2.8 * uStars * skyFade;
                }
              }
            }
          }

          // Crescent Moon
          if (uMoon > 0.01 && dir.y > 0.0) {
            float mDot = dot(dir, uMoonDir);
            float mGlow = pow(max(mDot, 0.0), 42.0) * 0.45 + pow(max(mDot, 0.0), 8.0) * 0.12;
            col += vec3(0.66, 0.80, 1.0) * mGlow * uMoon;

            vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
            vec3 up = cross(uMoonDir, right);
            vec2 local = vec2(dot(dir, right), dot(dir, up));
            float rOuter = 0.044;
            float outer = smoothstep(rOuter, rOuter - 0.003, length(local));
            float inner = smoothstep(rOuter * 0.88, rOuter * 0.88 - 0.003, length(local - vec2(0.016, 0.010)));
            float crescent = max(outer - inner, 0.0);
            col += vec3(1.0, 0.97, 0.90) * crescent * 2.1 * uMoon * smoothstep(0.0, 0.05, dir.y);
          }

          // High soft cirrus streaks
          if (dir.y > 0.03) {
            vec2 cUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.006, -uTime * 0.003);
            float cirrus = smoothstep(0.55, 0.84, fbm(vec2(cUv.x * 2.4, cUv.y * 0.65)));
            float cirrusAlpha = cirrus * 0.24 * smoothstep(0.04, 0.22, dir.y) * smoothstep(0.85, 0.25, dir.y);
            col = mix(col, uCloudLit, cirrusAlpha);
          }

          // Towering Shinkai cumulus layer 1 (distant dramatic horizon banks)
          vec4 cBack = evalClouds(dir, vec2(uTime * 0.0032, 2.4), 0.72, -0.02, 5.0);
          col = mix(col, cBack.rgb, cBack.a * 0.86);

          // Closer hero fluffy cloud bank drifting slowly across the sea
          vec4 cMid = evalClouds(dir, vec2(uTime * 0.0065 + 4.1, -1.7), 1.15, -0.08, 3.0);
          col = mix(col, cMid.rgb, cMid.a * 0.78);

          // Gentle horizon atmospheric veil matching ocean edge seamlessly
          float mist = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 8.0);
          col = mix(col, uHorizon, mist * 0.35);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  window.AnimeFilm.Shaders = window.AnimeFilm.Shaders || {};
  window.AnimeFilm.Shaders.createSkyMaterial = createSkyMaterial;
})();
