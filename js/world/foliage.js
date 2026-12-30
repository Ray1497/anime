(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const W = window.AnimeFilm.WORLD;
  const createToon = window.AnimeFilm.Shaders.createToonMaterial;
  const MathU = window.AnimeFilm.Math;

  function buildFoliage(scene) {
    const group = new THREE.Group();
    const rng = MathU.createRng(7721);

    const barkMat = createToon({
      color: "#4a3832",
      rimStrength: 0.35,
      shadowBoost: 0.50,
    });

    // Three layered cel-shaded sakura blossom tones (shadow underside, mid pink, sunlit blush)
    const blossomMatDeep = createToon({
      color: "#e685a2",
      rimStrength: 0.58,
      softToon: 0.25,
      swayAmp: 0.09,
      swayFreq: 1.5,
      shadowBoost: 0.62,
    });
    const blossomMatMid = createToon({
      color: "#f9b8cb",
      rimStrength: 0.68,
      softToon: 0.28,
      swayAmp: 0.12,
      swayFreq: 1.65,
      shadowBoost: 0.68,
    });
    const blossomMatTip = createToon({
      color: "#ffe6ee",
      rimStrength: 0.78,
      softToon: 0.32,
      swayAmp: 0.14,
      swayFreq: 1.8,
      shadowBoost: 0.74,
    });

    const deepPositions = [];
    const midPositions = [];
    const tipPositions = [];

    function addSakuraTree(x, y, z, scale, leanX, leanZ) {
      const tree = new THREE.Group();
      tree.position.set(x, y, z);

      // Sculpted curved trunk using CatmullRomCurve3 + TubeGeometry
      const trunkPts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(leanX * 0.25, 1.5 * scale, leanZ * 0.2),
        new THREE.Vector3(leanX * 0.7, 3.1 * scale, leanZ * 0.55),
        new THREE.Vector3(leanX * 1.15, 4.4 * scale, leanZ * 0.9),
      ];
      const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
      const trunkGeo = new THREE.TubeGeometry(trunkCurve, 10, 0.30 * scale, 7, false);
      tree.add(new THREE.Mesh(trunkGeo, barkMat));

      // Root flare mound
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.62 * scale, 0.9 * scale, 7), barkMat);
      root.position.y = 0.35 * scale;
      tree.add(root);

      // Spreading boughs radiating into a wide graceful umbrella
      const boughTips = [];
      const boughCount = 5;
      for (let i = 0; i < boughCount; i++) {
        const angle = (i / boughCount) * Math.PI * 2 + rng() * 0.45;
        const spread = (2.1 + rng() * 1.1) * scale;
        const start = trunkPts[2].clone().lerp(trunkPts[3], 0.35 + rng() * 0.55);
        const mid = new THREE.Vector3(
          start.x + Math.cos(angle) * spread * 0.55,
          start.y + (0.65 + rng() * 0.65) * scale,
          start.z + Math.sin(angle) * spread * 0.55
        );
        const end = new THREE.Vector3(
          start.x + Math.cos(angle) * spread,
          start.y + (0.95 + rng() * 1.0) * scale,
          start.z + Math.sin(angle) * spread
        );
        const bCurve = new THREE.CatmullRomCurve3([start, mid, end]);
        tree.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 7, 0.11 * scale, 6, false), barkMat));
        boughTips.push(mid, end);
      }
      boughTips.push(trunkPts[3].clone().add(new THREE.Vector3(0, 1.3 * scale, 0)));

      // Generate cloud-like layered sakura blossom puff coordinates in world space
      boughTips.forEach((tip) => {
        const count = 4;
        for (let k = 0; k < count; k++) {
          const ox = (rng() - 0.5) * 1.8 * scale;
          const oy = (rng() - 0.35) * 1.1 * scale;
          const oz = (rng() - 0.5) * 1.8 * scale;
          const s = (0.72 + rng() * 0.68) * scale;
          const wp = {
            x: x + tip.x + ox,
            y: y + tip.y + oy,
            z: z + tip.z + oz,
            sx: s * (1.05 + rng() * 0.3),
            sy: s * (0.68 + rng() * 0.25),
            sz: s * (1.05 + rng() * 0.3),
            rx: rng() * Math.PI,
            ry: rng() * Math.PI,
          };
          if (oy < -0.1 * scale) {
            deepPositions.push(wp);
          } else if (oy < 0.32 * scale) {
            midPositions.push(wp);
          } else {
            tipPositions.push(wp);
          }
        }
      });

      group.add(tree);
    }

    // Hero sakura trees arching gracefully across the crossing & hillside shrine
    addSakuraTree(-8.4, 0.2, -16.8, 1.25, 1.4, 2.3);
    addSakuraTree(8.9, 0.2, -16.6, 1.18, -1.2, 2.1);
    addSakuraTree(12.2, W.HILL_BASE_Y + 0.5, -22.5, 1.05, -0.5, 1.1);
    addSakuraTree(25.2, W.TORII_POS.y - 0.2, -23.8, 1.12, -1.1, 0.8);
    addSakuraTree(-18.5, W.HILL_BASE_Y, -20.8, 1.02, 0.8, 1.4);
    addSakuraTree(-31.5, W.HILL_BASE_Y, -20.5, 1.08, 0.9, 1.2);
    addSakuraTree(35.0, W.HILL_BASE_Y, -21.2, 1.04, -0.6, 1.2);
    addSakuraTree(-45.5, W.HILL_BASE_Y + 0.2, -21.0, 0.98, 0.5, 0.9);
    addSakuraTree(48.0, W.HILL_BASE_Y + 0.2, -21.8, 1.05, -0.5, 1.0);

    const puffGeo = new THREE.IcosahedronGeometry(1.0, 1);
    const dummy = new THREE.Object3D();

    function buildPuffInstanced(list, mat) {
      const im = new THREE.InstancedMesh(puffGeo, mat, list.length);
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rx, p.ry, 0);
        dummy.scale.set(p.sx, p.sy, p.sz);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      group.add(im);
    }

    buildPuffInstanced(deepPositions, blossomMatDeep);
    buildPuffInstanced(midPositions, blossomMatMid);
    buildPuffInstanced(tipPositions, blossomMatTip);

    // Coastal Japanese pine trees along hillside ridges & flanking the Torii overlook
    const pineLeafMat = createToon({
      color: "#2b5442",
      rimStrength: 0.35,
      softToon: 0.24,
      shadowBoost: 0.50,
    });
    const pineCount = 42;
    const pineTrunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 4.6, 6),
      barkMat,
      pineCount
    );
    const pineCones = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.35, 6.2, 7),
      pineLeafMat,
      pineCount
    );
    for (let i = 0; i < pineCount; i++) {
      const px = -85 + rng() * 170;
      const pz = -31 - rng() * 44;
      // Keep Torii Shot 6 camera corridor cleanly unobstructed
      if (px > 10 && px < 28 && pz > -39 && pz < -20) {
        dummy.position.set(px + 22, 0, pz - 12);
      } else {
        const distBack = MathU.clamp((-pz - 21) / 150, 0, 1);
        const py = W.HILL_BASE_Y + Math.pow(distBack, 1.35) * 28.0 + MathU.fbm2(px * 0.02 + 5.1, pz * 0.025 + 2.3, 3) * 14.0 * distBack;
        dummy.position.set(px, py + 2.0, pz);
      }
      const s = 0.85 + rng() * 0.75;
      dummy.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      pineTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.y += 3.2 * s;
      dummy.updateMatrix();
      pineCones.setMatrixAt(i, dummy.matrix);
    }
    pineTrunks.instanceMatrix.needsUpdate = true;
    pineCones.instanceMatrix.needsUpdate = true;
    group.add(pineTrunks, pineCones);

    // Swaying coastal grass tufts along railway embankment & stone steps
    const grassGeo = new THREE.ConeGeometry(0.14, 0.95, 4);
    grassGeo.translate(0, 0.47, 0);
    const grassMat = createToon({
      color: "#6b8f54",
      rimStrength: 0.48,
      swayAmp: 0.22,
      swayFreq: 2.3,
    });
    const grassCount = 150;
    const grass = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    for (let i = 0; i < grassCount; i++) {
      let gx = -55 + rng() * 110;
      if (Math.abs(gx) < 3.4) gx += gx < 0 ? -4.5 : 4.5;
      const side = rng() > 0.45 ? -15.4 - rng() * 0.9 : -9.4 + rng() * 0.5;
      dummy.position.set(gx, W.BALLAST_Y, side);
      dummy.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.2);
      dummy.scale.set(0.8 + rng() * 0.9, 0.65 + rng() * 0.9, 0.8 + rng() * 0.9);
      dummy.updateMatrix();
      grass.setMatrixAt(i, dummy.matrix);
    }
    grass.instanceMatrix.needsUpdate = true;
    group.add(grass);

    // Soaring coastal seagulls (articulated V-wings)
    const birdMat = createToon({ color: "#f6f2eb", side: THREE.DoubleSide, rimStrength: 0.7 });
    const birds = [];
    const wingGeo = new THREE.PlaneGeometry(0.85, 0.22);
    wingGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < 9; i++) {
      const bird = new THREE.Group();
      const wingL = new THREE.Mesh(wingGeo, birdMat);
      wingL.position.x = -0.42;
      const wingR = new THREE.Mesh(wingGeo, birdMat);
      wingR.position.x = 0.42;
      bird.add(wingL, wingR);
      group.add(bird);
      birds.push({
        grp: bird,
        wingL,
        wingR,
        orbitR: 20 + rng() * 34,
        height: 11 + rng() * 15,
        speed: 0.14 + rng() * 0.12,
        phase: rng() * Math.PI * 2,
        centerX: -22 + rng() * 30,
        centerZ: 18 + rng() * 48,
      });
    }

    scene.add(group);

    return {
      group,
      update(t) {
        // Stylized gentle flapping cadence (~12fps feel on wing beats while glide stays silky)
        const steppedT = Math.floor(t * 12.0) / 12.0;
        for (let i = 0; i < birds.length; i++) {
          const b = birds[i];
          const ang = t * b.speed + b.phase;
          const nx = b.centerX + Math.cos(ang) * b.orbitR;
          const nz = b.centerZ + Math.sin(ang) * b.orbitR * 0.65;
          const ny = b.height + Math.sin(ang * 2.0) * 1.4;
          b.grp.position.set(nx, ny, nz);
          b.grp.rotation.y = -ang + Math.PI * 0.5;
          const flap = Math.sin(steppedT * 5.2 + b.phase * 2.0) * 0.48 + 0.12;
          b.wingL.rotation.z = flap;
          b.wingR.rotation.z = -flap;
        }
      },
    };
  }

  window.AnimeFilm.World = window.AnimeFilm.World || {};
  window.AnimeFilm.World.buildFoliage = buildFoliage;
})();