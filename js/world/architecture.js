(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const W = window.AnimeFilm.WORLD;
  const createToon = window.AnimeFilm.Shaders.createToonMaterial;
  const Tex = window.AnimeFilm.Textures;
  const MathU = window.AnimeFilm.Math;

  function buildArchitecture(scene) {
    const group = new THREE.Group();
    const rng = MathU.createRng(4567);

    const roofBlueTex = Tex.createRoofTileTexture("#2c3c55", "#43587a", "#1c2638");
    const roofWarmTex = Tex.createRoofTileTexture("#543a33", "#745247", "#36241f");
    const roofDarkTex = Tex.createRoofTileTexture("#2d3138", "#484e58", "#1a1d22");
    const woodDarkTex = Tex.createWoodSidingTexture("#5a4538");
    const woodLightTex = Tex.createWoodSidingTexture("#8c735c");
    const windowTex = Tex.createWindowTexture();

    const glowingWindowMats = [];
    const glowingLampMats = [];
    const lampGlowSprites = [];
    const laundryMeshes = [];

    const roofMats = [
      createToon({ map: roofBlueTex, color: "#dce6f5", rimStrength: 0.45, specStrength: 0.16 }),
      createToon({ map: roofWarmTex, color: "#f0dfd4", rimStrength: 0.42, specStrength: 0.14 }),
      createToon({ map: roofDarkTex, color: "#ced2db", rimStrength: 0.48, specStrength: 0.18 }),
    ];
    const wallStuccoColors = ["#e8dfd2", "#dad6cc", "#d9c8b4", "#c7cfd6"];

    // Helper: create authentic Japanese hillside house with gable kawara roof, eaves, windows, AC unit
    function addHouse(x, y, z, w, h, d, yaw, styleIdx) {
      const hg = new THREE.Group();
      hg.position.set(x, y, z);
      hg.rotation.y = yaw;

      // Foundation concrete skirt
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.25, 0.7, d + 0.25),
        createToon({ color: "#8e8c87", rimStrength: 0.2 })
      );
      base.position.y = 0.35;
      hg.add(base);

      // Main house body
      const useWood = styleIdx % 3 === 0;
      const bodyMat = useWood
        ? createToon({ map: styleIdx % 2 === 0 ? woodDarkTex : woodLightTex, color: "#ece6de", rimStrength: 0.3 })
        : createToon({ color: wallStuccoColors[styleIdx % wallStuccoColors.length], rimStrength: 0.3 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
      body.position.y = 0.7 + h * 0.5;
      hg.add(body);

      // Sloped gable roof constructed cleanly with two tilted planes + triangular gable walls + ridge beam
      const rMat = roofMats[styleIdx % roofMats.length];
      const overhang = 0.75;
      const roofSlopeAngle = 0.46;
      const slopeLen = (d * 0.5 + overhang) / Math.cos(roofSlopeAngle);
      const ridgeH = Math.tan(roofSlopeAngle) * (d * 0.5);

      const roofF = new THREE.Mesh(new THREE.BoxGeometry(w + overhang * 2, 0.22, slopeLen), rMat);
      roofF.position.set(0, 0.7 + h + ridgeH * 0.44, d * 0.25 + overhang * 0.22);
      roofF.rotation.x = roofSlopeAngle;
      hg.add(roofF);

      const roofB = roofF.clone();
      roofB.position.z = -(d * 0.25 + overhang * 0.22);
      roofB.rotation.x = -roofSlopeAngle;
      hg.add(roofB);

      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(w + overhang * 2.08, 0.28, 0.34),
        createToon({ color: "#222936", rimStrength: 0.5 })
      );
      ridge.position.set(0, 0.7 + h + ridgeH + 0.08, 0);
      hg.add(ridge);

      // Triangular end gables
      const triShape = new THREE.Shape();
      triShape.moveTo(-d * 0.5, 0);
      triShape.lineTo(d * 0.5, 0);
      triShape.lineTo(0, ridgeH + 0.05);
      triShape.closePath();
      const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: w, bevelEnabled: false });
      triGeo.rotateY(Math.PI / 2);
      triGeo.translate(-w * 0.5, 0.7 + h, 0);
      hg.add(new THREE.Mesh(triGeo, bodyMat));

      // Glowing shoji/curtained windows (facing sea +Z)
      const winCount = Math.max(2, Math.floor(w / 2.6));
      const winFactor = 0.55 + rng() * 0.7;
      const winMat = createToon({
        map: windowTex,
        color: "#6b7385",
        emissive: "#ffcb7d",
        emissiveIntensity: 0.0,
        emissiveUseMap: true,
        rimStrength: 0.2,
      });
      glowingWindowMats.push({ mat: winMat, factor: winFactor, phase: rng() * 6.28 });

      const floors = h > 4.6 ? 2 : 1;
      for (let f = 0; f < floors; f++) {
        const wy = f === 0 ? 2.15 : 4.7;
        for (let k = 0; k < winCount; k++) {
          if (rng() < 0.18 && f === 1) continue;
          const wx = (k - (winCount - 1) * 0.5) * (w / winCount);
          const win = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.18), winMat);
          win.position.set(wx, wy, d * 0.5 + 0.03);
          hg.add(win);
          // Wooden sill
          const sill = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.09, 0.18),
            createToon({ color: "#42332a" })
          );
          sill.position.set(wx, wy - 0.62, d * 0.5 + 0.08);
          hg.add(sill);
        }
      }

      // 2nd floor balcony with fluttering laundry!
      if (floors === 2) {
        const balFloor = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.62, 0.14, 1.15),
          createToon({ color: "#5e5045" })
        );
        balFloor.position.set(0, 3.7, d * 0.5 + 0.55);
        hg.add(balFloor);
        const balRail = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.62, 0.85, 0.08),
          createToon({ color: "#3d3f4a" })
        );
        balRail.position.set(0, 4.18, d * 0.5 + 1.08);
        hg.add(balRail);

        if (rng() > 0.35) {
          const clothMat = createToon({
            color: rng() > 0.5 ? "#f5f0e8" : "#bdd5eb",
            side: THREE.DoubleSide,
            rimStrength: 0.5,
          });
          const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.82), clothMat);
          cloth.position.set((rng() - 0.5) * 1.4, 4.85, d * 0.5 + 0.95);
          hg.add(cloth);
          laundryMeshes.push({ mesh: cloth, phase: rng() * 6.28 });
        }
      }

      // Outdoor AC compressor unit detail
      const ac = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.56, 0.34),
        createToon({ color: "#c9c6be" })
      );
      ac.position.set(w * 0.5 - 0.9, 1.0, d * 0.5 + 0.22);
      hg.add(ac);

      group.add(hg);
    }

    // Tier 1 houses along terrace (leaving open stair gap near X=0 and clear sightline to Torii overlook!)
    const tier1Positions = [
      [-62, -24.5], [-49, -24.2], [-37, -23.8], [-26, -24.5], [-15.5, -23.6], [-6.8, -24.2],
      [28, -23.5], [40, -24.0], [53, -24.4], [66, -23.8],
    ];
    tier1Positions.forEach((p, idx) => {
      addHouse(
        p[0], W.HILL_BASE_Y, p[1],
        6.8 + rng() * 2.4,
        idx % 2 === 0 ? 5.6 : 3.6,
        5.8 + rng() * 1.6,
        (rng() - 0.5) * 0.14,
        idx
      );
    });

    // Tier 2 higher hillside homes
    const tier2Positions = [
      [-55, -36.5], [-40, -35.8], [-25, -36.2], [-10, -37.2],
      [36, -35.5], [51, -36.8],
    ];
    tier2Positions.forEach((p, idx) => {
      addHouse(
        p[0], W.HILL_BASE_Y + 3.8, p[1],
        7.2 + rng() * 2.2,
        5.2 + (idx % 2) * 0.8,
        5.6 + rng() * 1.4,
        (rng() - 0.5) * 0.16,
        idx + 5
      );
    });

    // 2. Hero Eastern Headland Vermilion Torii Gate & Stone Tōrō Lanterns
    const torii = new THREE.Group();
    torii.position.set(W.TORII_POS.x, W.TORII_POS.y, W.TORII_POS.z);
    torii.rotation.y = W.TORII_YAW;

    const vermilionMat = createToon({
      color: "#d43e2f",
      rimStrength: 0.62,
      specStrength: 0.15,
      shadowBoost: 0.52,
    });
    const darkCapMat = createToon({ color: "#1c1f26", rimStrength: 0.5 });
    const stoneMat = createToon({ color: "#9c9a92", rimStrength: 0.35 });

    [-2.55, 2.55].forEach((px) => {
      // Stone pedestal (`亀腹`)
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.72, 10), stoneMat);
      base.position.set(px, 0.36, 0);
      torii.add(base);
      // Tapered vermilion pillar (`柱`)
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.5, 12), vermilionMat);
      pillar.position.set(px, 3.35, 0);
      pillar.rotation.z = px < 0 ? -0.025 : 0.025;
      torii.add(pillar);
    });
    // Lower tie beam (`貫`)
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 0.24), vermilionMat);
    nuki.position.set(0, 4.75, 0);
    torii.add(nuki);
    // Upper lintel (`島木`)
    const shimaki = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.42, 0.56), vermilionMat);
    shimaki.position.set(0, 5.88, 0);
    torii.add(shimaki);
    // Gently upturned curved top cap (`笠木`)
    const kasagiShape = new THREE.Shape();
    kasagiShape.moveTo(-4.45, 0.22);
    kasagiShape.quadraticCurveTo(0, -0.22, 4.45, 0.22);
    kasagiShape.lineTo(4.35, 0.52);
    kasagiShape.quadraticCurveTo(0, 0.14, -4.35, 0.52);
    kasagiShape.closePath();
    const kasagiGeo = new THREE.ExtrudeGeometry(kasagiShape, { depth: 0.72, bevelEnabled: false });
    kasagiGeo.translate(0, 6.02, -0.36);
    torii.add(new THREE.Mesh(kasagiGeo, darkCapMat));
    // Center tablet (`額束`)
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.85, 0.16), darkCapMat);
    plaque.position.set(0, 5.28, 0.06);
    torii.add(plaque);

    // Pair of traditional carved Stone Lanterns (`石燈籠`) flanking Torii
    const warmGlowTex = Tex.createGlowSpriteTexture("rgba(255,245,205,1.0)", "rgba(255,175,85,0.65)");
    [-3.7, 3.7].forEach((lx) => {
      const lGrp = new THREE.Group();
      lGrp.position.set(lx, 0, 1.35);
      lGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 0.82), stoneMat));
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.25, 6), stoneMat);
      stem.position.y = 0.72;
      lGrp.add(stem);
      const fireboxMat = new THREE.MeshBasicMaterial({ color: "#3d3326" });
      glowingLampMats.push({ mat: fireboxMat, onHex: 0xffd07a, offHex: 0x3d3326 });
      const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.46), fireboxMat);
      firebox.position.y = 1.56;
      lGrp.add(firebox);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.44, 4), stoneMat);
      cap.position.y = 1.98;
      cap.rotation.y = Math.PI / 4;
      lGrp.add(cap);

      const sprMat = new THREE.SpriteMaterial({
        map: warmGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.0,
      });
      const spr = new THREE.Sprite(sprMat);
      spr.position.y = 1.56;
      spr.scale.set(2.4, 2.4, 1);
      lGrp.add(spr);
      lampGlowSprites.push(sprMat);

      torii.add(lGrp);
    });
    group.add(torii);

    // 3. Hero Illuminated Japanese Vending Machine (`自販機`) beside crossing
    const vendTex = Tex.createVendingTexture();
    const vendFrontMat = createToon({
      map: vendTex,
      color: "#d8dee8",
      emissive: "#cceaff",
      emissiveIntensity: 0.0,
      emissiveUseMap: true,
      rimStrength: 0.35,
    });
    glowingWindowMats.push({ mat: vendFrontMat, factor: 1.25, phase: 0.0, alwaysSlight: true });
    const vendGrp = new THREE.Group();
    vendGrp.position.set(5.45, W.ROAD_Y, -15.2);
    const vendBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.92, 0.78),
      [
        createToon({ color: "#d63f3b" }),
        createToon({ color: "#d63f3b" }),
        createToon({ color: "#e5e0d9" }),
        createToon({ color: "#32353d" }),
        vendFrontMat,
        createToon({ color: "#dbd6ce" }),
      ]
    );
    vendBody.position.y = 0.96;
    vendGrp.add(vendBody);
    const vendLight = new THREE.PointLight("#aee0ff", 0, 9.5, 1.7);
    vendLight.position.set(0, 1.35, 1.25);
    vendGrp.add(vendLight);
    group.add(vendGrp);

    // 4. Seaside Bus Stop (`汐風ヶ丘`) on west crossing corner
    const busStop = new THREE.Group();
    busStop.position.set(-8.6, W.ROAD_Y, -7.8);
    const bsBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 12), stoneMat);
    bsBase.position.y = 0.07;
    busStop.add(bsBase);
    const bsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 8), createToon({ color: "#3b5f8c" }));
    bsPole.position.y = 1.2;
    busStop.add(bsPole);
    const bsSignTex = Tex.createSignTexture("汐風ヶ丘", "BUS STOP", "#f5f2ea", "#203e66", "#2c5a8a");
    const bsDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.06, 20),
      createToon({ map: bsSignTex, color: "#ffffff" })
    );
    bsDisc.rotation.x = Math.PI / 2;
    bsDisc.position.y = 2.32;
    busStop.add(bsDisc);
    // Wooden bench beside bus stop
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.44), createToon({ color: "#8c6b4e" }));
    benchSeat.position.set(1.3, 0.46, 0.0);
    busStop.add(benchSeat);
    [-0.65, 0.65].forEach((bx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.36), createToon({ color: "#3a3d45" }));
      leg.position.set(1.3 + bx, 0.23, 0.0);
      busStop.add(leg);
    });
    group.add(busStop);

    // 5. Curved Orange-rimmed Convex Traffic Mirror (`カーブミラー`)
    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(-3.85, W.ROAD_Y, -8.5);
    const mPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 3.05, 8), createToon({ color: "#6e7378" }));
    mPole.position.y = 1.52;
    mirrorGrp.add(mPole);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.055, 8, 20),
      createToon({ color: "#eb6c28", rimStrength: 0.55 })
    );
    rim.position.set(0.18, 2.86, 0.16);
    rim.rotation.y = 0.55;
    mirrorGrp.add(rim);
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
      createToon({ color: "#8fb6d6", rimStrength: 0.85, specStrength: 0.9, specPower: 64 })
    );
    glass.rotation.x = Math.PI * 0.5;
    glass.rotation.z = -0.55;
    glass.position.set(0.18, 2.86, -0.02);
    mirrorGrp.add(glass);
    group.add(mirrorGrp);

    // 6. Warm Coastal Streetlamps + Utility Poles + Power Wires
    const woodPoleMat = createToon({ color: "#4d433c", rimStrength: 0.35 });
    const lampXs = [-52, -26, -12.5, 13.5, 30, 56];
    const streetPointLights = [];

    lampXs.forEach((lx, idx) => {
      const sp = new THREE.Group();
      sp.position.set(lx, W.ROAD_Y, -8.25);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 6.2, 8), woodPoleMat);
      pole.position.y = 3.1;
      sp.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 1.35), createToon({ color: "#3d424c" }));
      arm.position.set(0, 5.45, 0.65);
      arm.rotation.x = -0.15;
      sp.add(arm);

      const bulbMat = new THREE.MeshBasicMaterial({ color: "#524c44" });
      glowingLampMats.push({ mat: bulbMat, onHex: 0xffe0a8, offHex: 0x524c44 });
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), bulbMat);
      bulb.position.set(0, 5.5, 1.25);
      sp.add(bulb);

      const sprMat = new THREE.SpriteMaterial({
        map: warmGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.0,
      });
      const spr = new THREE.Sprite(sprMat);
      spr.position.set(0, 5.38, 1.25);
      spr.scale.set(4.8, 4.8, 1);
      sp.add(spr);
      lampGlowSprites.push(sprMat);

      // Soft localized light cone pool near crossing only (performance-friendly!)
      if (idx === 2 || idx === 3) {
        const pl = new THREE.PointLight("#ffc77a", 0, 16, 1.7);
        pl.position.set(0, 5.1, 1.25);
        sp.add(pl);
        streetPointLights.push(pl);
      }

      // Utility crossarm for nostalgic anime power-line network
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.09), woodPoleMat);
      bar.position.set(0, 6.0, 0);
      sp.add(bar);
      if (idx % 2 === 0) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 8), createToon({ color: "#596068" }));
        drum.position.set(0.32, 4.9, -0.18);
        sp.add(drum);
      }
      group.add(sp);
    });

    // Sagging power lines strung between coastal streetlamp poles
    const wireMat = new THREE.MeshBasicMaterial({ color: "#262b36" });
    for (let i = 0; i < lampXs.length - 1; i++) {
      [-0.75, 0.0, 0.75].forEach((ox) => {
        const geo = MathU.createCatenaryTube(
          new THREE.Vector3(lampXs[i] + ox, 6.05, -8.25),
          new THREE.Vector3(lampXs[i + 1] + ox, 6.05, -8.25),
          0.55 + Math.abs(ox) * 0.12,
          0.014,
          12
        );
        group.add(new THREE.Mesh(geo, wireMat));
      });
    }

    scene.add(group);

    return {
      group,
      update(t, atmo) {
        // Houses glow warm amber progressively during sunset -> blue hour -> starry night
        for (let i = 0; i < glowingWindowMats.length; i++) {
          const item = glowingWindowMats[i];
          const flicker = 0.94 + 0.06 * Math.sin(t * 0.9 + item.phase);
          const base = item.alwaysSlight ? 0.28 : 0.0;
          item.mat.uniforms.uEmissiveStrength.value = (base + atmo.windowGlow * 1.15 * item.factor) * flicker;
        }
        vendLight.intensity = atmo.lampGlow * 2.8;

        for (let i = 0; i < glowingLampMats.length; i++) {
          const l = glowingLampMats[i];
          l.mat.color.setHex(atmo.lampGlow > 0.28 ? l.onHex : l.offHex);
        }
        for (let i = 0; i < lampGlowSprites.length; i++) {
          lampGlowSprites[i].opacity = atmo.lampGlow * 0.85;
        }
        for (let i = 0; i < streetPointLights.length; i++) {
          streetPointLights[i].intensity = atmo.lampGlow * 2.4;
        }

        // Subtle coastal breeze ruffling balcony laundry
        for (let i = 0; i < laundryMeshes.length; i++) {
          const ld = laundryMeshes[i];
          ld.mesh.rotation.x = 0.12 + Math.sin(t * 2.4 + ld.phase) * 0.18;
        }
      },
    };
  }

  window.AnimeFilm.World = window.AnimeFilm.World || {};
  window.AnimeFilm.World.buildArchitecture = buildArchitecture;
})();
