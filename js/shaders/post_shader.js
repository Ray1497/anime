(function () {
  window.AnimeFilm = window.AnimeFilm || {};

  const FULLSCREEN_VERT = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  function createBrightPassMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: 0.78 },
        uSoftKnee: { value: 0.45 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        precision highp float;
        uniform sampler2D tDiffuse;
        uniform float uThreshold;
        uniform float uSoftKnee;
        varying vec2 vUv;

        void main() {
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float knee = uThreshold * uSoftKnee;
          float soft = clamp(lum - uThreshold + knee, 0.0, 2.0 * knee);
          soft = soft * soft / max(4.0 * knee, 0.0001);
          float contrib = max(soft, lum - uThreshold) / max(lum, 0.0001);
          gl_FragColor = vec4(col * clamp(contrib, 0.0, 2.0), 1.0);
        }
      `,
    });
  }

  function createBlurMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uDirection: { value: new THREE.Vector2(1.0, 0.0) },
        uResolution: { value: new THREE.Vector2(640, 360) },
        uRadius: { value: 1.4 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        precision highp float;
        uniform sampler2D tDiffuse;
        uniform vec2 uDirection;
        uniform vec2 uResolution;
        uniform float uRadius;
        varying vec2 vUv;

        void main() {
          vec2 stepUv = uDirection * (uRadius / max(uResolution, vec2(1.0)));
          vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
          sum += texture2D(tDiffuse, vUv + stepUv * 1.384615).rgb * 0.316216;
          sum += texture2D(tDiffuse, vUv - stepUv * 1.384615).rgb * 0.316216;
          sum += texture2D(tDiffuse, vUv + stepUv * 3.230769).rgb * 0.070270;
          sum += texture2D(tDiffuse, vUv - stepUv * 3.230769).rgb * 0.070270;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });
  }

  function createCompositeMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        tStreak: { value: null },
        uTime: { value: 0 },
        uExposure: { value: 1.02 },
        uBloomStrength: { value: 0.65 },
        uStreakStrength: { value: 0.32 },
        uGradeWarm: { value: 0.1 },
        uGradeCool: { value: 0.1 },
      },
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: `
        precision highp float;
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform sampler2D tStreak;
        uniform float uTime;
        uniform float uExposure;
        uniform float uBloomStrength;
        uniform float uStreakStrength;
        uniform float uGradeWarm;
        uniform float uGradeCool;
        varying vec2 vUv;

        vec3 acesFilm(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          // Subtle cinema lens radial chromatic aberration near edges
          vec2 center = vUv - 0.5;
          float r2 = dot(center, center);
          vec2 caOffset = center * r2 * 0.0055;

          float colR = texture2D(tScene, vUv + caOffset).r;
          float colG = texture2D(tScene, vUv).g;
          float colB = texture2D(tScene, vUv - caOffset).b;
          vec3 col = vec3(colR, colG, colB);

          // Additive soft diffusion bloom (classic CoMix Wave glow)
          vec3 bloom = texture2D(tBloom, vUv).rgb;
          col += bloom * uBloomStrength;

          // Anamorphic cyan/warm horizontal flare streak
          vec3 streak = texture2D(tStreak, vUv).rgb;
          col += streak * vec3(0.88, 0.96, 1.15) * uStreakStrength;

          // Linearize sRGB-tuned shader buffers before ACES Filmic Tone Mapping
          col = pow(max(col, vec3(0.0)), vec3(2.2));
          col *= uExposure;
          col = acesFilm(col);

          // Painterly split-tone color grading (cool indigo shadows, warm peach highlights)
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          vec3 shadowTint = vec3(-0.02, 0.01, 0.08) * (1.0 - lum) * uGradeCool;
          vec3 highlightTint = vec3(0.08, 0.03, -0.02) * lum * uGradeWarm;
          col = clamp(col + shadowTint + highlightTint, 0.0, 1.0);

          // Gentle saturation lift for rich anime vibrancy
          col = mix(vec3(lum), col, 1.09);

          // Soft cinematic vignette
          float vig = 1.0 - smoothstep(0.32, 0.92, length(center * vec2(1.12, 1.28)));
          col *= mix(0.68, 1.0, vig);

          // Delicate 35mm film grain (prevents sky gradient banding too!)
          float grain = (hash(vUv * 960.0 + fract(uTime * 13.7) * 50.0) - 0.5) * 0.022;
          col = clamp(col + grain, 0.0, 1.0);

          // sRGB gamma encode for final canvas presentation
          col = pow(col, vec3(1.0 / 2.2));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  window.AnimeFilm.Shaders = window.AnimeFilm.Shaders || {};
  window.AnimeFilm.Shaders.createBrightPassMaterial = createBrightPassMaterial;
  window.AnimeFilm.Shaders.createBlurMaterial = createBlurMaterial;
  window.AnimeFilm.Shaders.createCompositeMaterial = createCompositeMaterial;
})();
