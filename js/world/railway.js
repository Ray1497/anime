(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const W = window.AnimeFilm.WORLD;
  const createToon = window.AnimeFilm.Shaders.createToonMaterial;
  const Tex = window.AnimeFilm.Textures;
  const MathU = window.AnimeFilm.Math;

  function buildRailway(scene) {
    const group = new THREE.Group();

    // 1. Crushed granite ballast embankment
    const ballastTex = Tex.createBallastTexture();
    const ballastGeo = new THREE.BoxGeometry(460, 0.36, 4.9);
    const ballastMat = createToon({
      map: ballastTex,
      color: "#d2ccc4",
      rimStrength: 0.14,
      softToon: 0.3,
      shadowBoost: 0.52,
    });
    const ballast = new THREE.Mesh(ballastGeo, ballastMat);
    ballast.position.set(0, W.BALLAST_Y - 0.12, W.RAIL_Z);
    group.add(ballast);

    // 2. Instanced Wooden Sleepers / Ties
    const sleeperCount = 660;
    const sleeperGeo = new THREE.BoxGeometry(0.24, 0.12, 2.3);
    const sleeperMat = createToon({
      color: "#4d3d33",
      rimStrength: 0.18,
      shadowBoost: 0.48,
    });
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      dummy.position.set(-224 + i * 0.68, W.BALLAST_Y + 0.04, W.RAIL_Z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    sleepers.instanceMatrix.needsUpdate = true;
    group.add(sleepers);

    // 3. Dual continuous steel rails (top running face EXACTLY at W.RAIL_TOP_Y = 0.14)
    const railMat = createToon({
      color: "#7c828c",
      rimStrength: 0.72,
      specStrength: 0.65,
      specPower: 48,
    });
    const railHeadGeo = new THREE.BoxGeometry(460, 0.055, 0.085);
    const railWebGeo = new THREE.BoxGeometry(460, 0.085, 0.036);
    const offsets = [-W.RAIL_GAUGE * 0.5, W.RAIL_GAUGE * 0.5];
    for (let i = 0; i < offsets.length; i++) {
      const rz = W.RAIL_Z + offsets[i];
      const head = new THREE.Mesh(railHeadGeo, railMat);
      head.position.set(0, W.RAIL_TOP_Y - 0.0275, rz);
      group.add(head);
      const web = new THREE.Mesh(railWebGeo, createToon({ color: "#4d4b4a", rimStrength: 0.2 }));
      web.position.set(0, W.RAIL_TOP_Y - 0.095, rz);
      group.add(web);
    }

    // 4. Crossing concrete deck pad flush between rails (X=-2.6..2.6)
    const deckMat = createToon({ color: "#9c9a96", rimStrength: 0.22 });
    const deckCenter = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.14, W.RAIL_GAUGE - 0.14), deckMat);
    deckCenter.position.set(0, W.RAIL_TOP_Y - 0.085, W.RAIL_Z);
    group.add(deckCenter);
    const deckS = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.14, 1.5), deckMat);
    deckS.position.set(0, W.RAIL_TOP_Y - 0.09, W.RAIL_Z + 1.48);
    group.add(deckS);
    const deckN = deckS.clone();
    deckN.position.z = W.RAIL_Z - 1.48;
    group.add(deckN);

    // Yellow painted safety edge strips on crossing pad
    const yellowLineMat = createToon({ color: "#e8be4a", rimStrength: 0.25 });
    const yl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 4.3), yellowLineMat);
    yl.position.set(-2.35, 0.075, W.RAIL_Z);
    group.add(yl);
    const yr = yl.clone();
    yr.position.x = 2.35;
    group.add(yr);

    // 5. Catenary Poles (架線柱) & True Catenary Overhead Wires
    const poleMat = createToon({ color: "#8c9194", rimStrength: 0.45 });
    const armMat = createToon({ color: "#525860", rimStrength: 0.50 });
    const wireMat = new THREE.MeshBasicMaterial({ color: "#2b303a" });
    const insMat = createToon({ color: "#b6c2c9", rimStrength: 0.65 });

    const poleXs = [];
    for (let x = -182; x <= 182; x += 28) {
      poleXs.push(x);
    }

    poleXs.forEach((px) => {
      const pGroup = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 7.6, 8), poleMat);
      pole.position.set(px, 3.65, W.RAIL_Z - 2.85);
      pGroup.add(pole);

      // Cantilever truss extending over railway track
      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 3.4), armMat);
      upperArm.position.set(px, 6.42, W.RAIL_Z - 1.15);
      pGroup.add(upperArm);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 3.5), armMat);
      brace.position.set(px, 5.95, W.RAIL_Z - 1.2);
      brace.rotation.x = -0.26;
      pGroup.add(brace);

      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.98, 5), armMat);
      drop.position.set(px, 5.94, W.RAIL_Z);
      pGroup.add(drop);

      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8), insMat);
      ins.rotation.x = Math.PI / 2;
      ins.position.set(px, 6.42, W.RAIL_Z - 2.0);
      pGroup.add(ins);

      group.add(pGroup);
    });

    // Overhead contact wire (level at Y = 5.45 exactly!) + sagging messenger wire
    const contactWire = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 370, 5), wireMat);
    contactWire.rotation.z = Math.PI / 2;
    contactWire.position.set(0, W.WIRE_CONTACT_Y, W.RAIL_Z);
    group.add(contactWire);

    for (let i = 0; i < poleXs.length - 1; i++) {
      const x0 = poleXs[i];
      const x1 = poleXs[i + 1];
      const msgGeo = MathU.createCatenaryTube(
        new THREE.Vector3(x0, 6.38, W.RAIL_Z),
        new THREE.Vector3(x1, 6.38, W.RAIL_Z),
        0.58,
        0.014,
        12
      );
      group.add(new THREE.Mesh(msgGeo, wireMat));

      // Vertical dropper wires linking messenger to contact wire
      for (let d = 1; d <= 3; d++) {
        const u = d / 4;
        const dx = MathU.lerp(x0, x1, u);
        const sagY = 6.38 - 4 * u * (1 - u) * 0.58;
        const h = sagY - W.WIRE_CONTACT_Y;
        const dropper = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, h, 4), wireMat);
        dropper.position.set(dx, W.WIRE_CONTACT_Y + h * 0.5, W.RAIL_Z);
        group.add(dropper);
      }

      // Outer feeder wire running along north side of poles
      const feedGeo = MathU.createCatenaryTube(
        new THREE.Vector3(x0, 6.85, W.RAIL_Z - 2.6),
        new THREE.Vector3(x1, 6.85, W.RAIL_Z - 2.6),
        0.42,
        0.018,
        10
      );
      group.add(new THREE.Mesh(feedGeo, wireMat));
    }

    // 6. Hero Railroad Level Crossing (`踏切`) — South & North Gates + Flashing Lamps
    const stripeTex = Tex.createHazardStripeTexture();
    const stripeMat = createToon({
      map: stripeTex,
      color: "#ffffff",
      rimStrength: 0.45,
      specStrength: 0.15,
    });
    const darkMetalMat = createToon({
      color: "#22262e",
      rimStrength: 0.45,
      specStrength: 0.25,
    });
    const crossbuckTex = Tex.createSignTexture("踏切注意", "RAILROAD CROSSING", "#f7f3e8", "#1d222e", "#d63b30");
    const crossbuckMat = createToon({ map: crossbuckTex, color: "#fff8f0", rimStrength: 0.35 });
    const glowRedTex = Tex.createGlowSpriteTexture("rgba(255,95,80,1.0)", "rgba(255,32,26,0.72)");

    const lampMeshes = [];
    const lampSprites = [];
    const barrierPivots = [];
    const barrierTipMats = [];

    function createCrossingPost(x, z, armDirX, faceSign) {
      const postGrp = new THREE.Group();
      postGrp.position.set(x, W.ROAD_Y, z);

      // Concrete foundation plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.68), createToon({ color: "#b6b1a8" }));
      plinth.position.y = 0.14;
      postGrp.add(plinth);

      // Yellow-black striped vertical mast
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 4.1, 10), stripeMat);
      mast.position.y = 2.18;
      postGrp.add(mast);

      // Signal speaker horn near top
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 8), darkMetalMat);
      horn.rotation.x = faceSign * Math.PI * 0.42;
      horn.position.set(0, 3.85, faceSign * 0.22);
      postGrp.add(horn);

      // Classic X-shaped Japanese crossbuck
      const cbGrp = new THREE.Group();
      cbGrp.position.set(0, 3.32, faceSign * 0.14);
      const bladeGeo = new THREE.BoxGeometry(1.18, 0.15, 0.04);
      const b1 = new THREE.Mesh(bladeGeo, stripeMat);
      b1.rotation.z = Math.PI / 4;
      const b2 = new THREE.Mesh(bladeGeo, stripeMat);
      b2.rotation.z = -Math.PI / 4;
      cbGrp.add(b1, b2);
      postGrp.add(cbGrp);

      // Rectangular signboard below lamps: 踏切注意
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.05), crossbuckMat);
      sign.position.set(0, 2.74, faceSign * 0.15);
      postGrp.add(sign);

      // Dual hooded alternating red warning lamps
      [-0.28, 0.28].forEach((lx, idx) => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.18), darkMetalMat);
        housing.position.set(lx, 2.15, faceSign * 0.18);
        postGrp.add(housing);

        const visor = new THREE.Mesh(
          new THREE.CylinderGeometry(0.125, 0.125, 0.22, 12, 1, true, 0, Math.PI),
          darkMetalMat
        );
        visor.rotation.x = Math.PI / 2;
        visor.rotation.y = faceSign > 0 ? 0 : Math.PI;
        visor.position.set(lx, 2.15, faceSign * 0.30);
        postGrp.add(visor);

        const lensMat = new THREE.MeshBasicMaterial({ color: "#3b1012" });
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.105, 14), lensMat);
        lens.position.set(lx, 2.15, faceSign * 0.28);
        if (faceSign < 0) lens.rotation.y = Math.PI;
        postGrp.add(lens);

        const sprMat = new THREE.SpriteMaterial({
          map: glowRedTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.0,
        });
        const spr = new THREE.Sprite(sprMat);
        spr.position.set(lx, 2.15, faceSign * 0.34);
        spr.scale.set(1.65, 1.65, 1);
        postGrp.add(spr);

        lampMeshes.push({ mat: lensMat, side: idx });
        lampSprites.push({ mat: sprMat, side: idx });
      });

      // Motorized barrier box housing (slightly offset beside mast)
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.38), createToon({ color: "#d6a62e", rimStrength: 0.45 }));
      box.position.set(armDirX * 0.44, 0.62, 0.05 * faceSign);
      postGrp.add(box);

      // Pivoting barrier arm (`遮斷桿`)
      const pivot = new THREE.Group();
      pivot.position.set(armDirX * 0.44, 0.98, 0.20 * faceSign);

      const armLen = 4.95;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, armLen, 8), stripeMat);
      arm.rotation.z = armDirX > 0 ? -Math.PI / 2 : Math.PI / 2;
      arm.position.x = armDirX * (armLen * 0.5);
      pivot.add(arm);

      // Counterweight behind hinge
      const cw = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.14), darkMetalMat);
      cw.position.x = -armDirX * 0.42;
      pivot.add(cw);

      // Red LED tip marker lamp on barrier arm
      const tipMat = new THREE.MeshBasicMaterial({ color: "#4d1212" });
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), tipMat);
      tip.position.set(armDirX * (armLen * 0.88), 0.05, 0);
      pivot.add(tip);
      barrierTipMats.push(tipMat);

      // Start vertical/open
      pivot.rotation.z = armDirX > 0 ? Math.PI * 0.48 : -Math.PI * 0.48;
      postGrp.add(pivot);
      barrierPivots.push({ pivot, dir: armDirX });

      group.add(postGrp);
    }

    // South post (facing +Z coastal road, arm extends right/+X across crossing)
    createCrossingPost(-2.95, -9.55, 1, 1);
    // North post (facing -Z hillside, arm extends left/-X)
    createCrossingPost(2.95, -15.45, -1, -1);

    // Real-time red warning light splash on road & girl silhouette
    const warningPointLight = new THREE.PointLight("#ff3028", 0, 14, 1.8);
    warningPointLight.position.set(-2.95, 2.2, -8.8);
    group.add(warningPointLight);

    // Small wooden/metal Stop sign (`止まれ`) south-right of crossing
    const stopTex = Tex.createSignTexture("止まれ", "STOP", "#c93832", "#fff6ef", "#fff6ef");
    const stopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), poleMat);
    stopPole.position.set(3.15, 1.15, -8.8);
    group.add(stopPole);
    const stopSign = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.04, 3),
      createToon({ map: stopTex, color: "#ffecea" })
    );
    stopSign.rotation.x = Math.PI / 2;
    stopSign.rotation.z = Math.PI;
    stopSign.position.set(3.15, 2.25, -8.76);
    group.add(stopSign);

    scene.add(group);

    return {
      group,
      update(t, crossingState) {
        const alert = crossingState.alert; // 0..1
        const gateClosed = crossingState.gateClosed; // 0 (open vertical) .. 1 (horizontal down)

        // Authentic alternating railroad crossing dual lamps (~2 Hz crisp blink)
        const pulse = Math.sin(t * 7.4);
        const leftOn = alert > 0.05 && pulse >= 0 ? 1.0 : 0.0;
        const rightOn = alert > 0.05 && pulse < 0 ? 1.0 : 0.0;

        for (let i = 0; i < lampMeshes.length; i++) {
          const isOn = lampMeshes[i].side === 0 ? leftOn : rightOn;
          lampMeshes[i].mat.color.setHex(isOn > 0.5 ? 0xff4238 : 0x3b1012);
          lampSprites[i].mat.opacity = isOn * alert * 0.96;
        }
        for (let i = 0; i < barrierTipMats.length; i++) {
          barrierTipMats[i].color.setHex(alert > 0.1 && (pulse > -0.2) ? 0xff3b30 : 0x4d1212);
        }
        warningPointLight.intensity = alert * (leftOn > 0.5 || rightOn > 0.5 ? 3.2 : 1.0);

        // Animate barrier arms smoothly from vertical open (~86 deg) to horizontal closed (0 deg)
        for (let i = 0; i < barrierPivots.length; i++) {
          const b = barrierPivots[i];
          const angle = MathU.lerp(Math.PI * 0.47, 0.0, gateClosed);
          b.pivot.rotation.z = b.dir > 0 ? angle : -angle;
        }
      },
    };
  }

  window.AnimeFilm.World = window.AnimeFilm.World || {};
  window.AnimeFilm.World.buildRailway = buildRailway;
})();
