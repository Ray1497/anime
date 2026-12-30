(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const W = window.AnimeFilm.WORLD;
  const createToon = window.AnimeFilm.Shaders.createToonMaterial;
  const Tex = window.AnimeFilm.Textures;
  const MathU = window.AnimeFilm.Math;

  function buildTetrapodGeometry() {
    // Authentic 4-legged Japanese coastal tetrapod merged into one BufferGeometry
    const baseDirs = [
      new THREE.Vector3(1, 1, 1).normalize(),
      new THREE.Vector3(-1, -1, 1).normalize(),
      new THREE.Vector3(-1, 1, -1).normalize(),
      new THREE.Vector3(1, -1, -1).normalize(),
    ];
    const positions = [];
    const normals = [];
    const uvs = [];
    const legGeo = new THREE.CylinderGeometry(0.28, 0.56, 1.55, 7, 1);
    const capGeo = new THREE.SphereGeometry(0.28, 7, 5);
    const coreGeo = new THREE.IcosahedronGeometry(0.54, 0);

    function appendGeo(geo, mat4) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(mat4);
      const pos = g.attributes.position.array;
      const nrm = g.attributes.normal.array;
      const uv = g.attributes.uv ? g.attributes.uv.array : null;
      for (let i = 0; i < pos.length; i++) {
        positions.push(pos[i]);
        normals.push(nrm[i]);
      }
      const vertCount = pos.length / 3;
      for (let i = 0; i < vertCount; i++) {
        if (uv) {
          uvs.push(uv[i * 2], uv[i * 2 + 1]);
        } else {
          uvs.push(0.5, 0.5);
        }
      }
    }

    appendGeo(coreGeo, new THREE.Matrix4());
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < baseDirs.length; i++) {
      const d = baseDirs[i];
      const q = new THREE.Quaternion().setFromUnitVectors(up, d);
      const mLeg = new THREE.Matrix4().compose(
        d.clone().multiplyScalar(0.75),
        q,
        new THREE.Vector3(1, 1, 1)
      );
      appendGeo(legGeo, mLeg);
      const mCap = new THREE.Matrix4().compose(
        d.clone().multiplyScalar(1.50),
        q,
        new THREE.Vector3(1, 0.72, 1)
      );
      appendGeo(capGeo, mCap);
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    return merged;
  }

  function buildTerrainCoast(scene) {
    const group = new THREE.Group();
    const rng = MathU.createRng(9123);

    // 1. Stylized Ocean Shader Plane
    const oceanGeo = new THREE.PlaneGeometry(760, 560, 130, 96);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = window.AnimeFilm.Shaders.createOceanMaterial();
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(0, W.SEA_LEVEL, 255);
    group.add(oceanMesh);

    // 2. Curved sandy cove along the base of the seawall
    const sandMat = createToon({
      color: "#d6c5a3",
      rimStrength: 0.25,
      softToon: 0.35,
      shadowBoost: 0.62,
    });
    const sandGeo = new THREE.PlaneGeometry(460, 22, 60, 8);
    sandGeo.rotateX(-Math.PI / 2);
    const sPos = sandGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const x = sPos.getX(i);
      const z = sPos.getZ(i); // -11..+11 local
      const shoreCurve = Math.sin(x * 0.025) * 1.6 + Math.cos(x * 0.06) * 0.8;
      const slope = -0.22 * (z + 11) + 0.6;
      sPos.setY(i, W.SEA_LEVEL + slope + shoreCurve * 0.05);
    }
    sandGeo.computeVertexNormals();
    const sandMesh = new THREE.Mesh(sandGeo, sandMat);
    sandMesh.position.set(0, 0, 7.5);
    group.add(sandMesh);

    // 3. Weathered concrete seawall facing +Z
    const seawallTex = Tex.createSeawallTexture();
    const seawallMat = createToon({
      map: seawallTex,
      color: "#e6e2da",
      rimStrength: 0.35,
      shadowBoost: 0.58,
    });
    const wallH = W.ROAD_Y - W.SEA_LEVEL + 1.8;
    const seawall = new THREE.Mesh(new THREE.BoxGeometry(440, wallH, 1.4), seawallMat);
    seawall.position.set(0, W.ROAD_Y - wallH * 0.5 + 0.15, W.SEAWALL_Z - 0.5);
    group.add(seawall);

    // Coping stone ledge along seawall top
    const curbMat = createToon({ color: "#cbc6bc", rimStrength: 0.45 });
    const curb = new THREE.Mesh(new THREE.BoxGeometry(440, 0.34, 1.05), curbMat);
    curb.position.set(0, W.ROAD_Y + 0.16, W.SEAWALL_Z - 0.45);
    group.add(curb);

    // Stone stairs descending seawall to beach at X = +9.5..+12.5
    const stairGroup = new THREE.Group();
    const stairMat = createToon({ color: "#b6b1a8", rimStrength: 0.35 });
    for (let i = 0; i < 14; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 0.48), stairMat);
      step.position.set(11.0, W.ROAD_Y - 0.15 - i * 0.27, 0.35 + i * 0.34);
      stairGroup.add(step);
    }
    const stairWallL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 5.2), curbMat);
    stairWallL.position.set(9.35, -1.9, 2.3);
    stairWallL.rotation.x = 0.67;
    stairGroup.add(stairWallL);
    const stairWallR = stairWallL.clone();
    stairWallR.position.x = 12.65;
    stairGroup.add(stairWallR);
    group.add(stairGroup);

    // 4. Instanced 3D Tetrapods (消波塊) clustered along splash zone
    const tetraGeo = buildTetrapodGeometry();
    const tetraMat = createToon({
      color: "#a8aca8",
      rimStrength: 0.45,
      softToon: 0.2,
      shadowBoost: 0.52,
    });
    const tetraCount = 68;
    const tetrapods = new THREE.InstancedMesh(tetraGeo, tetraMat, tetraCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tetraCount; i++) {
      // Natural piles leaving a clean sandy gap right beside the stairs
      let x;
      if (i < 34) {
        x = -128 + rng() * 134; // West coast dense breakwaters
      } else {
        x = 15 + rng() * 115; // East coast breakwaters
      }
      const z = 1.6 + rng() * 6.2;
      const scale = 0.85 + rng() * 0.45;
      const piledY = z < 3.8 && rng() > 0.55 ? 0.95 : 0.0;
      dummy.position.set(x, W.SEA_LEVEL + 0.55 + piledY + rng() * 0.4, z);
      dummy.rotation.set(rng() * Math.PI, rng() * Math.PI * 2, rng() * Math.PI);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      tetrapods.setMatrixAt(i, dummy.matrix);
    }
    tetrapods.instanceMatrix.needsUpdate = true;
    group.add(tetrapods);

    // 5. Coastal asphalt road + perpendicular crossing lane
    const roadTex = Tex.createRoadTexture();
    const roadMat = createToon({
      map: roadTex,
      color: "#d4d4dc",
      rimStrength: 0.16,
      softToon: 0.28,
      shadowBoost: 0.54,
    });
    const roadMesh = new THREE.Mesh(new THREE.BoxGeometry(440, 0.22, 8.2), roadMat);
    roadMesh.position.set(0, W.ROAD_Y - 0.11, -5.0);
    group.add(roadMesh);

    // Crosswalk zebra road connecting seaside road north across the rail tracks
    const cwTex = Tex.createCrosswalkTexture();
    const cwMat = createToon({
      map: cwTex,
      color: "#dedee6",
      rimStrength: 0.18,
      softToon: 0.28,
      shadowBoost: 0.56,
    });
    const cwSouth = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.6), cwMat);
    cwSouth.rotation.x = -Math.PI / 2;
    cwSouth.position.set(0, W.ROAD_Y + 0.015, -7.2);
    group.add(cwSouth);

    const northLane = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 8.8), createToon({
      color: "#434756",
      rimStrength: 0.15,
      softToon: 0.28,
    }));
    northLane.position.set(0, W.ROAD_Y - 0.1, -14.2);
    group.add(northLane);

    // 6. White coastal steel guardrail along Z = -0.95 (gap at stairs X=9.3..12.7)
    const railMat = createToon({
      color: "#eef0f2",
      rimStrength: 0.65,
      specStrength: 0.22,
      specPower: 28,
    });
    function buildGuardrailSpan(xStart, xEnd) {
      const len = xEnd - xStart;
      const cx = (xStart + xEnd) * 0.5;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.26, 0.09), railMat);
      topBar.position.set(cx, W.ROAD_Y + 0.78, -0.96);
      group.add(topBar);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.06), railMat);
      midBar.position.set(cx, W.ROAD_Y + 0.44, -0.96);
      group.add(midBar);
      const count = Math.floor(len / 3.2);
      const postGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.92, 6);
      const posts = new THREE.InstancedMesh(postGeo, railMat, count + 1);
      const d = new THREE.Object3D();
      for (let i = 0; i <= count; i++) {
        d.position.set(xStart + (i / count) * len, W.ROAD_Y + 0.46, -0.96);
        d.rotation.set(0, 0, 0);
        d.scale.setScalar(1);
        d.updateMatrix();
        posts.setMatrixAt(i, d.matrix);
      }
      posts.instanceMatrix.needsUpdate = true;
      group.add(posts);
    }
    buildGuardrailSpan(-180, 9.2);
    buildGuardrailSpan(12.8, 180);

    // 7. Concrete hillside retaining wall behind railway (gap for stairs at X = -2.2..2.2)
    const retainMat = createToon({
      map: seawallTex,
      color: "#d4cec6",
      rimStrength: 0.30,
      shadowBoost: 0.56,
    });
    function addRetain(cx, width) {
      const rw = new THREE.Mesh(new THREE.BoxGeometry(width, 3.8, 2.2), retainMat);
      rw.position.set(cx, 1.55, W.HILL_WALL_Z - 1.1);
      rw.rotation.x = 0.08;
      group.add(rw);
    }
    addRetain(-112, 218);
    addRetain(112, 218);

    // North terrace pavement & hillside ground
    const terraceMat = createToon({
      color: "#6a7076",
      rimStrength: 0.2,
      softToon: 0.3,
    });
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(440, 1.0, 18), terraceMat);
    terrace.position.set(0, W.HILL_BASE_Y - 0.5, -26.5);
    group.add(terrace);

    // Stone stairway climbing from north side of crossing up to the hillside lane & shrine!
    for (let i = 0; i < 16; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 0.54), stairMat);
      st.position.set(0, 0.1 + i * 0.21, -16.0 - i * 0.42);
      group.add(st);
    }
    const shrineStepping = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 0.65), stairMat);
    for (let i = 0; i < 20; i++) {
      const s = shrineStepping.clone();
      const t = i / 19;
      s.position.set(
        MathU.lerp(4.0, W.TORII_POS.x - 1.4, t),
        MathU.lerp(W.HILL_BASE_Y + 0.1, W.TORII_POS.y - 0.1, t),
        MathU.lerp(-20.2, W.TORII_POS.z + 2.2, t)
      );
      s.rotation.y = W.TORII_YAW;
      group.add(s);
    }

    // Lush undulating hillside mountain backdrop rising behind town
    const hillGeo = new THREE.PlaneGeometry(520, 150, 96, 36);
    hillGeo.rotateX(-Math.PI / 2);
    const hPos = hillGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const x = hPos.getX(i);
      const zLocal = hPos.getZ(i); // -75 (far back) .. +75 (front edge)
      const distBack = MathU.clamp((75 - zLocal) / 150, 0, 1);
      const ridge =
        MathU.fbm2(x * 0.02 + 5.1, zLocal * 0.025 + 2.3, 4) * 28.0 * Math.pow(distBack, 0.85);
      const eastPeak = Math.exp(-Math.pow((x - 18) / 28, 2) - Math.pow((zLocal - 56) / 18, 2)) * 6.5;
      const sideCliff = Math.exp(-Math.pow(zLocal / 42, 2)) * (Math.abs(x) > 55 ? 8.0 : 0.0);
      hPos.setY(i, W.HILL_BASE_Y - 0.4 + Math.pow(distBack, 1.45) * 32.0 + ridge + eastPeak + sideCliff);
    }
    hillGeo.computeVertexNormals();
    const hillMat = createToon({
      color: "#3f6e50",
      rimStrength: 0.28,
      softToon: 0.35,
      shadowBoost: 0.56,
    });
    const hillMesh = new THREE.Mesh(hillGeo, hillMat);
    hillMesh.position.set(0, 0, -96);
    group.add(hillMesh);

    // Flattened grassy shrine overlook bluff under Torii so it never floats!
    const bluffGeo = new THREE.CylinderGeometry(8.5, 16.5, 11.2, 18);
    const bluff = new THREE.Mesh(bluffGeo, createToon({ color: "#4d7854", rimStrength: 0.32 }));
    bluff.position.set(W.TORII_POS.x, W.TORII_POS.y - 5.65, W.TORII_POS.z);
    group.add(bluff);

    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.2, 0.45, 20),
      createToon({ color: "#b9b3a7", rimStrength: 0.35 })
    );
    plaza.position.set(W.TORII_POS.x, W.TORII_POS.y - 0.2, W.TORII_POS.z);
    group.add(plaza);

    // Distant western peninsula silhouette curving across the bay horizon
    const penGeo = new THREE.ConeGeometry(42, 26, 16);
    const pen = new THREE.Mesh(penGeo, createToon({ color: "#3d5e64", rimStrength: 0.25 }));
    pen.scale.set(2.4, 1.0, 0.7);
    pen.position.set(-165, 5.5, 22);
    group.add(pen);

    // 8. Hero Enoshima-style Distant Island + White Lighthouse + Rotating Beam
    const island = new THREE.Group();
    island.position.set(W.ISLAND_POS.x, W.ISLAND_POS.y, W.ISLAND_POS.z);

    const rockGeo = new THREE.DodecahedronGeometry(26, 2);
    const rPos = rockGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const vz = rPos.getZ(i);
      const n = 0.78 + MathU.fbm2(vx * 0.08, vz * 0.08, 3) * 0.42;
      rPos.setXYZ(i, vx * 1.45 * n, Math.max(vy * 0.78, -4.0), vz * 0.92 * n);
    }
    rockGeo.computeVertexNormals();
    const islandRock = new THREE.Mesh(
      rockGeo,
      createToon({ color: "#4e6268", rimStrength: 0.42, shadowBoost: 0.50 })
    );
    islandRock.position.y = 4.2;
    island.add(islandRock);

    const capGeo = new THREE.SphereGeometry(20, 14, 10);
    const cap = new THREE.Mesh(
      capGeo,
      createToon({ color: "#3a664b", rimStrength: 0.35 })
    );
    cap.scale.set(1.5, 0.52, 0.92);
    cap.position.y = 19.0;
    island.add(cap);

    // Tapered White Lighthouse Tower with red band
    const lhTower = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 2.35, 13.5, 12),
      createToon({ color: "#f6f2eb", rimStrength: 0.65 })
    );
    lhTower.position.set(0, 32.5, 0);
    island.add(lhTower);

    const lhStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(1.66, 1.88, 2.8, 12),
      createToon({ color: "#d6483e", rimStrength: 0.55 })
    );
    lhStripe.position.set(0, 34.8, 0);
    island.add(lhStripe);

    const lhGallery = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 0.45, 12),
      createToon({ color: "#333944" })
    );
    lhGallery.position.set(0, 39.2, 0);
    island.add(lhGallery);

    const lhDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      createToon({ color: "#c9463c" })
    );
    lhDome.position.set(0, 41.0, 0);
    island.add(lhDome);

    const beaconMat = new THREE.MeshBasicMaterial({ color: "#fff6cc" });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.5, 10), beaconMat);
    beacon.position.set(0, 40.2, 0);
    island.add(beacon);

    // Rotating volumetric lighthouse light beam cones
    const beamPivot = new THREE.Group();
    beamPivot.position.set(0, 40.2, 0);

    const beamGeo = new THREE.ConeGeometry(16, 145, 18, 1, true);
    beamGeo.translate(0, -72.5, 0);
    beamGeo.rotateZ(Math.PI / 2);

    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uStrength: { value: 0.0 },
        uColor: { value: new THREE.Color("#ffefc2") },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float uStrength;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          float along = clamp(vUv.y, 0.0, 1.0);
          float fade = pow(along, 1.9);
          float edge = pow(abs(dot(vNormalV, vViewDir)), 1.5);
          float alpha = fade * edge * 0.24 * uStrength;
          gl_FragColor = vec4(uColor * (1.2 + fade * 0.8), alpha);
        }
      `,
    });

    const beam1 = new THREE.Mesh(beamGeo, beamMat);
    beam1.rotation.z = -0.10;
    const beam2 = new THREE.Mesh(beamGeo, beamMat);
    beam2.rotation.y = Math.PI;
    beam2.rotation.z = -0.10;
    beamPivot.add(beam1, beam2);
    island.add(beamPivot);

    // Soft additive halo sprite around lighthouse lantern
    const glowTex = Tex.createGlowSpriteTexture("rgba(255,252,225,1)", "rgba(255,220,130,0.6)");
    const lhGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.0,
    });
    const lhGlow = new THREE.Sprite(lhGlowMat);
    lhGlow.position.set(0, 40.2, 0);
    lhGlow.scale.set(16, 16, 1);
    island.add(lhGlow);

    group.add(island);
    scene.add(group);

    return {
      group,
      oceanMat,
      beamPivot,
      beamMat,
      lhGlowMat,
      lighthouseWorldPos: new THREE.Vector3(W.ISLAND_POS.x, W.ISLAND_POS.y + 40.2, W.ISLAND_POS.z),
      update(t, atmo, trainState) {
        const beamAngle = t * 0.42;
        beamPivot.rotation.y = -beamAngle;
        beamMat.uniforms.uStrength.value = atmo.beamStrength;
        lhGlowMat.opacity = atmo.beamStrength * 0.85;

        oceanMat.uniforms.uTime.value = t;
        oceanMat.uniforms.uSunDir.value.copy(atmo.sunDir);
        oceanMat.uniforms.uMoonDir.value.copy(atmo.moonDir);
        oceanMat.uniforms.uSeaDeep.value.copy(atmo.seaDeep);
        oceanMat.uniforms.uSeaShallow.value.copy(atmo.seaShallow);
        oceanMat.uniforms.uSeaGlint.value.copy(atmo.seaGlint);
        oceanMat.uniforms.uHorizon.value.copy(atmo.horizon);
        oceanMat.uniforms.uZenith.value.copy(atmo.zenith);
        oceanMat.uniforms.uSunGlow.value.copy(atmo.sunGlow);
        oceanMat.uniforms.uFogColor.value.copy(atmo.fogColor);
        oceanMat.uniforms.uFogDensity.value = atmo.fogDensity;
        oceanMat.uniforms.uStars.value = atmo.stars;
        oceanMat.uniforms.uMoon.value = atmo.moon;
        oceanMat.uniforms.uBeamAngle.value = beamAngle;
        oceanMat.uniforms.uBeamStrength.value = atmo.beamStrength;
        oceanMat.uniforms.uTrainX.value = trainState.x;
        oceanMat.uniforms.uTrainGlow.value = trainState.visible ? MathU.lerp(0.18, 1.0, atmo.windowGlow) : 0.0;
      },
    };
  }

  window.AnimeFilm.World = window.AnimeFilm.World || {};
  window.AnimeFilm.World.buildTerrainCoast = buildTerrainCoast;
})();
