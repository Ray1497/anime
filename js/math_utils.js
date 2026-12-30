(function () {
  window.AnimeFilm = window.AnimeFilm || {};

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function smootherstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function easeOutBack(t, overshoot) {
    const c1 = overshoot !== undefined ? overshoot : 1.15;
    const c3 = c1 + 1;
    const u = clamp(t, 0, 1);
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  }

  // Deterministic Mulberry32 PRNG so scene layout is identical every run
  function createRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, y) {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  }

  function valueNoise2(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
  }

  function fbm2(x, y, octaves) {
    let val = 0;
    let amp = 0.5;
    let freq = 1.0;
    const oct = octaves || 4;
    for (let i = 0; i < oct; i++) {
      val += amp * valueNoise2(x * freq, y * freq);
      freq *= 2.02;
      amp *= 0.5;
    }
    return val;
  }

  function hexToColor(hex) {
    return new THREE.Color(hex);
  }

  function sampleColorKey(keys, t, field, target) {
    const out = target || new THREE.Color();
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = smootherstep(a.t, b.t, t);
        const ca = new THREE.Color(a[field]);
        const cb = new THREE.Color(b[field]);
        out.copy(ca).lerp(cb, u);
        return out;
      }
    }
    out.set(keys[keys.length - 1][field]);
    return out;
  }

  function sampleScalarKey(keys, t, field) {
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = smootherstep(a.t, b.t, t);
        return lerp(a[field], b[field], u);
      }
    }
    return keys[keys.length - 1][field];
  }

  // Evaluate complete interpolated atmosphere state at film time `t`
  function evaluateAtmosphere(t) {
    const keys = window.AnimeFilm.TIME_KEYS;
    const wrappedT = ((t % 75.0) + 75.0) % 75.0;

    const elevDeg = sampleScalarKey(keys, wrappedT, "sunElev");
    const azimDeg = sampleScalarKey(keys, wrappedT, "sunAzim");
    const elev = THREE.MathUtils.degToRad(elevDeg);
    const azim = THREE.MathUtils.degToRad(azimDeg);

    // Direction toward the sun (South-Southwest sky over the ocean)
    const sunDir = new THREE.Vector3(
      Math.cos(elev) * Math.sin(azim),
      Math.sin(elev),
      -Math.cos(elev) * Math.cos(azim)
    ).normalize();

    // Moon sits opposite-high in the South-Southeast sky during night
    const moonElev = THREE.MathUtils.degToRad(26.5 + Math.sin(wrappedT * 0.05) * 2.0);
    const moonAzim = THREE.MathUtils.degToRad(-146.0);
    const moonDir = new THREE.Vector3(
      Math.cos(moonElev) * Math.sin(moonAzim),
      Math.sin(moonElev),
      -Math.cos(moonElev) * Math.cos(moonAzim)
    ).normalize();

    // Active directional key light comes from sun in day, seamlessly switches to moon at night
    const isNightBlend = smoothstep(2.0, -7.0, elevDeg);
    const keyDir = sunDir.clone().lerp(moonDir, isNightBlend).normalize();
    if (keyDir.y < 0.14) {
      keyDir.y = 0.14;
      keyDir.normalize();
    }

    return {
      t: wrappedT,
      sunElevDeg: elevDeg,
      sunDir,
      moonDir,
      keyDir,
      zenith: sampleColorKey(keys, wrappedT, "zenith"),
      midSky: sampleColorKey(keys, wrappedT, "midSky"),
      horizon: sampleColorKey(keys, wrappedT, "horizon"),
      cloudLit: sampleColorKey(keys, wrappedT, "cloudLit"),
      cloudShade: sampleColorKey(keys, wrappedT, "cloudShade"),
      cloudRim: sampleColorKey(keys, wrappedT, "cloudRim"),
      sunColor: sampleColorKey(keys, wrappedT, "sunColor"),
      sunGlow: sampleColorKey(keys, wrappedT, "sunGlow"),
      keyColor: sampleColorKey(keys, wrappedT, "keyColor"),
      keyIntensity: sampleScalarKey(keys, wrappedT, "keyIntensity"),
      hemiSky: sampleColorKey(keys, wrappedT, "hemiSky"),
      hemiGround: sampleColorKey(keys, wrappedT, "hemiGround"),
      hemiIntensity: sampleScalarKey(keys, wrappedT, "hemiIntensity"),
      shadowTint: sampleColorKey(keys, wrappedT, "shadowTint"),
      rimColor: sampleColorKey(keys, wrappedT, "rimColor"),
      fogColor: sampleColorKey(keys, wrappedT, "fogColor"),
      fogDensity: sampleScalarKey(keys, wrappedT, "fogDensity"),
      seaDeep: sampleColorKey(keys, wrappedT, "seaDeep"),
      seaShallow: sampleColorKey(keys, wrappedT, "seaShallow"),
      seaGlint: sampleColorKey(keys, wrappedT, "seaGlint"),
      stars: sampleScalarKey(keys, wrappedT, "stars"),
      moon: sampleScalarKey(keys, wrappedT, "moon"),
      lampGlow: sampleScalarKey(keys, wrappedT, "lampGlow"),
      windowGlow: sampleScalarKey(keys, wrappedT, "windowGlow"),
      beamStrength: sampleScalarKey(keys, wrappedT, "beamStrength"),
      godRayStrength: sampleScalarKey(keys, wrappedT, "godRayStrength"),
      exposure: sampleScalarKey(keys, wrappedT, "exposure"),
      gradeWarm: sampleScalarKey(keys, wrappedT, "gradeWarm"),
      gradeCool: sampleScalarKey(keys, wrappedT, "gradeCool"),
      bloomStrength: sampleScalarKey(keys, wrappedT, "bloomStrength"),
    };
  }

  // Create sagging power-line TubeGeometry between two 3D points
  function createCatenaryTube(p0, p1, sag, radius, segments) {
    const segs = segments || 14;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = new THREE.Vector3().lerpVectors(p0, p1, u);
      const droop = 4 * u * (1 - u) * sag;
      p.y -= droop;
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, segs, radius, 5, false);
  }

  window.AnimeFilm.Math = {
    clamp,
    lerp,
    smoothstep,
    smootherstep,
    easeOutBack,
    createRng,
    hash2,
    valueNoise2,
    fbm2,
    hexToColor,
    evaluateAtmosphere,
    createCatenaryTube,
  };
})();
