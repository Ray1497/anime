(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const W = window.AnimeFilm.WORLD;
  const createToon = window.AnimeFilm.Shaders.createToonMaterial;
  const Tex = window.AnimeFilm.Textures;
  const MathU = window.AnimeFilm.Math;

  function buildPropsFx(scene) {
    const group = new THREE.Group();
    const rng = MathU.createRng(3319);

    // 1. Hero Protagonist High School Girl Silhouette (back-view Shinkai framing)
    const girl = new THREE.Group();
    girl.position.set(-1.35, W.ROAD_Y, -8.35);
    girl.rotation.y = Math.PI + 0.25; // facing track & oncoming sunset train

    const navyMat = createToon({ color: "#1c233b", rimStrength: 0.72, shadowBoost: 0.45 });
    const whiteMat = createToon({ color: "#f4f1ea", rimStrength: 0.75 });
    const skinMat = createToon({ color: "#e8c4b4", rimStrength: 0.65 });
    const hairMat = createToon({ color: "#181826", rimStrength: 0.78, specStrength: 0.28, specPower: 32 });
    const scarfMat = createToon({ color: "#cf3a38", rimStrength: 0.85, side: THREE.DoubleSide });
    const bagMat = createToon({ color: "#3d2c28", rimStrength: 0.48 });

    // Legs & loafers
    [-0.10, 0.10].forEach((lx) => {
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.56, 8), skinMat);
      sock.position.set(lx, 0.36, 0);
      girl.add(sock);
      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.22, 8), navyMat);
      calf.position.set(lx, 0.18, 0);
      girl.add(calf);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.18), bagMat);
      shoe.position.set(lx, 0.03, 0.04);
      girl.add(shoe);
    });

    // Pleated sailor skirt swaying gently
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.30, 0.40, 14), navyMat);
    skirt.position.y = 0.78;
    girl.add(skirt);

    // Upper torso (white sailor blouse + navy collar flap)
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 0.96;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.42, 10), whiteMat);
    torso.position.y = 0.21;
    torsoPivot.add(torso);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.12), navyMat);
    collar.position.set(0, 0.34, -0.10);
    collar.rotation.x = 0.18;
    torsoPivot.add(collar);

    // Arms & leather school bag hanging right side
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.42, 7), whiteMat);
    armL.position.set(-0.18, 0.20, 0);
    armL.rotation.z = 0.12;
    const armR = armL.clone();
    armR.position.x = 0.18;
    armR.rotation.z = -0.12;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.26, 0.34), bagMat);
    bag.position.set(0.24, -0.05, 0.04);
    torsoPivot.add(armL, armR, bag);

    // Head & bob hair strands fluttering subtly
    const headGrp = new THREE.Group();
    headGrp.position.y = 0.56;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), skinMat);
    headGrp.add(head);
    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), hairMat);
    hairCrown.position.y = 0.015;
    headGrp.add(hairCrown);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), hairMat);
    hairBack.position.set(0, -0.06, -0.09);
    headGrp.add(hairBack);
    torsoPivot.add(headGrp);

    // Streaming crimson scarf driven dynamically by wind & train wake
    const scarfSegs = [];
    let scarfParent = torsoPivot;
    for (let s = 0; s < 5; s++) {
      const segPivot = new THREE.Group();
      if (s === 0) {
        segPivot.position.set(0.06, 0.42, -0.10);
      } else {
        segPivot.position.set(0, 0, -0.18);
      }
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.11 - s * 0.01, 0.025, 0.20), scarfMat);
      mesh.position.z = -0.09;
      segPivot.add(mesh);
      scarfParent.add(segPivot);
      scarfSegs.push(segPivot);
      scarfParent = segPivot;
    }

    girl.add(torsoPivot);
    group.add(girl);

    // 2. Classic Japanese Coastal Bicycle parked beside white guardrail
    const bike = new THREE.Group();
    bike.position.set(4.6, W.ROAD_Y, -1.75);
    bike.rotation.y = Math.PI * 0.92;
    bike.rotation.x = 0.10; // gently leaning on kickstand

    const frameMat = createToon({ color: "#4e808a", rimStrength: 0.65 });
    const tireMat = createToon({ color: "#22242b", rimStrength: 0.35 });
    const rimMat = createToon({ color: "#d4d8de", rimStrength: 0.72, specStrength: 0.45 });
    [-0.52, 0.52].forEach((wx) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 18), tireMat);
      tire.position.set(wx, 0.35, 0);
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.014, 6, 16), rimMat);
      wheelRim.position.set(wx, 0.35, 0);
      bike.add(tire, wheelRim);
    });
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 6), frameMat);
    topTube.rotation.z = Math.PI * 0.46;
    topTube.position.set(0.02, 0.68, 0);
    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), frameMat);
    downTube.rotation.z = -0.68;
    downTube.position.set(0.18, 0.54, 0);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 6), rimMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0.42, 0.94, 0);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.30), rimMat);
    basket.position.set(0.56, 0.80, 0);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.14), bagMat);
    seat.position.set(-0.22, 0.78, 0);
    bike.add(topTube, downTube, handle, basket, seat);
    group.add(bike);

    // 3. GPU-style Instanced Drifting Sakura Petals (with train-wake vortex turbulence!)
    const petalTex = Tex.createPetalTexture();
    const petalGeo = new THREE.PlaneGeometry(0.16, 0.16);
    const petalMat = new THREE.MeshBasicMaterial({
      map: petalTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      alphaTest: 0.15,
    });
    const petalCount = 280;
    const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    const petalData = [];
    for (let i = 0; i < petalCount; i++) {
      petalData.push({
        x: -28 + rng() * 58,
        y: rng() * 14,
        z: -19 + rng() * 26,
        vx: 0.65 + rng() * 0.95,
        vy: -(0.35 + rng() * 0.55),
        vz: 0.35 + rng() * 0.75,
        rotX: rng() * Math.PI * 2,
        rotY: rng() * Math.PI * 2,
        rotZ: rng() * Math.PI * 2,
        spin: 1.5 + rng() * 3.0,
        scale: 0.75 + rng() * 0.9,
      });
    }
    group.add(petals);

    // 4. Nighttime Warm Fireflies drifting around crossing sakura & hillside
    const ffCount = 65;
    const ffGeo = new THREE.BufferGeometry();
    const ffPos = new Float32Array(ffCount * 3);
    const ffSeeds = [];
    for (let i = 0; i < ffCount; i++) {
      const fx = -24 + rng() * 48;
      const fy = 0.8 + rng() * 6.5;
      const fz = -20 + rng() * 18;
      ffPos[i * 3] = fx;
      ffPos[i * 3 + 1] = fy;
      ffPos[i * 3 + 2] = fz;
      ffSeeds.push({ x: fx, y: fy, z: fz, phase: rng() * Math.PI * 2, speed: 0.4 + rng() * 0.6 });
    }
    ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
    const ffTex = Tex.createGlowSpriteTexture("rgba(255,248,170,1.0)", "rgba(255,210,80,0.45)");
    const ffMat = new THREE.PointsMaterial({
      map: ffTex,
      size: 0.62,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.0,
    });
    const fireflies = new THREE.Points(ffGeo, ffMat);
    group.add(fireflies);

    // 5. Golden Hour Volumetric Crepuscular God Rays slanting over the crossing
    const rayGeo = new THREE.PlaneGeometry(14, 38);
    const rayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color("#ffd096") },
        uStrength: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform vec3 uColor;
        uniform float uStrength;
        varying vec2 vUv;
        void main() {
          float xFade = sin(vUv.x * 3.14159);
          float yFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float a = pow(xFade, 2.2) * yFade * 0.10 * uStrength;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    });
    const rays = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(rayGeo, rayMat);
      r.position.set(-14 + i * 9.5, 10.5, -5.0 + i * 3.2);
      r.rotation.set(0.22, -0.45, -0.78);
      group.add(r);
      rays.push(r);
    }

    const dummy = new THREE.Object3D();
    scene.add(group);

    return {
      group,
      update(t, dt, atmo, trainState) {
        // Subtle breathing & head turn watching the approaching train
        torsoPivot.rotation.x = Math.sin(t * 1.45) * 0.015;
        let headYaw = Math.sin(t * 0.45) * 0.12;
        if (trainState.visible && Math.abs(trainState.x) < 42) {
          headYaw = MathU.clamp(trainState.x * -0.025, -0.45, 0.45);
        }
        headGrp.rotation.y = headYaw;

        // Wind gusts surge strongly when train speeds past crossing!
        const proximity = trainState.visible
          ? Math.exp(-Math.pow(trainState.x / 18.0, 2))
          : 0.0;
        const windForce = 0.55 + proximity * 1.15;

        for (let s = 0; s < scarfSegs.length; s++) {
          scarfSegs[s].rotation.y = Math.sin(t * (3.8 + proximity * 8.0) - s * 0.9) * (0.14 + 0.08 * s) * windForce;
          scarfSegs[s].rotation.x = -0.18 + Math.cos(t * (2.9 + proximity * 6.0) - s * 0.8) * 0.12 * windForce;
        }
        skirt.rotation.z = Math.sin(t * 2.4) * 0.02 + proximity * 0.06;

        // Drifting petals with gentle 18fps hand-animated tumble
        const safeDt = Math.min(dt, 0.05);
        for (let i = 0; i < petalCount; i++) {
          const p = petalData[i];
          const wake = trainState.visible && Math.abs(p.x - trainState.x) < 16 && Math.abs(p.z - W.RAIL_Z) < 10 ? 2.8 : 0.0;
          p.x += (p.vx + Math.sin(t * 1.2 + i) * 0.4 + wake * trainState.dir * 2.1) * safeDt;
          p.y += (p.vy + wake * 1.35 + Math.cos(t * 2.1 + i * 0.5) * 0.18) * safeDt;
          p.z += (p.vz + Math.sin(t * 0.9 + i * 0.7) * 0.35 + wake * 1.2) * safeDt;

          if (p.y < -0.2 || p.x > 34 || p.z > 12) {
            p.x = -26 + rng() * 48;
            p.y = 7.5 + rng() * 6.5;
            p.z = -18 + rng() * 20;
          }

          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(
            p.rotX + t * p.spin,
            p.rotY + t * p.spin * 0.7,
            p.rotZ + t * 0.9
          );
          dummy.scale.setScalar(p.scale);
          dummy.updateMatrix();
          petals.setMatrixAt(i, dummy.matrix);
        }
        petals.instanceMatrix.needsUpdate = true;
        petalMat.color.setHex(atmo.stars > 0.5 ? 0xb4a4c9 : 0xffffff);

        // Fireflies drift lazily at blue hour / starry night
        const ffArr = ffGeo.attributes.position.array;
        for (let i = 0; i < ffCount; i++) {
          const s = ffSeeds[i];
          ffArr[i * 3] = s.x + Math.sin(t * s.speed + s.phase) * 1.4;
          ffArr[i * 3 + 1] = s.y + Math.sin(t * s.speed * 1.4 + s.phase) * 0.6;
          ffArr[i * 3 + 2] = s.z + Math.cos(t * s.speed * 0.8 + s.phase) * 1.2;
        }
        ffGeo.attributes.position.needsUpdate = true;
        ffMat.opacity = MathU.smoothstep(0.28, 0.82, atmo.stars) * (0.7 + 0.3 * Math.sin(t * 2.2));

        // Crepuscular god rays tint warmly during golden hour / sunset
        rayMat.uniforms.uColor.value.copy(atmo.sunGlow);
        rayMat.uniforms.uStrength.value = atmo.godRayStrength;
      },
    };
  }

  window.AnimeFilm.World = window.AnimeFilm.World || {};
  window.AnimeFilm.World.buildPropsFx = buildPropsFx;
})();