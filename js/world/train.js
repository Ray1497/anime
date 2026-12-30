(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const W = window.AnimeFilm.WORLD;
  const createToon = window.AnimeFilm.Shaders.createToonMaterial;
  const Tex = window.AnimeFilm.Textures;
  const MathU = window.AnimeFilm.Math;

  function buildTrain(scene) {
    const root = new THREE.Group();
    root.position.set(-160, 0, W.RAIL_Z);

    const sideTex = Tex.createTrainSideTexture();
    const destTex = Tex.createTrainDestTexture();
    const glowWarmTex = Tex.createGlowSpriteTexture("rgba(255,248,220,1.0)", "rgba(255,205,120,0.65)");
    const glowRedTex = Tex.createGlowSpriteTexture("rgba(255,88,75,1.0)", "rgba(255,25,25,0.6)");
    const sparkTex = Tex.createGlowSpriteTexture("rgba(215,245,255,1.0)", "rgba(110,195,255,0.85)");

    const bodySideMat = createToon({
      map: sideTex,
      color: "#ffffff",
      rimStrength: 0.52,
      specStrength: 0.25,
      specPower: 38,
    });
    const creamMat = createToon({ color: "#f2ead6", rimStrength: 0.52, specStrength: 0.22 });
    const greenMat = createToon({ color: "#20523b", rimStrength: 0.48, specStrength: 0.24 });
    const roofMat = createToon({ color: "#4e545e", rimStrength: 0.55, specStrength: 0.20 });
    const steelMat = createToon({ color: "#2c3138", rimStrength: 0.45, specStrength: 0.35 });
    const wheelMat = createToon({ color: "#454a54", rimStrength: 0.65, specStrength: 0.55 });
    const brassMat = createToon({ color: "#dfb352", rimStrength: 0.72, specStrength: 0.65 });
    const interiorGlowMat = new THREE.MeshBasicMaterial({ color: "#ffda99" });
    const windowGlassMat = createToon({
      color: "#ffd99a",
      emissive: "#ffc972",
      emissiveIntensity: 0.35,
      rimStrength: 0.85,
      specStrength: 0.85,
      specPower: 64,
      transparent: true,
      opacity: 0.90,
    });
    const silhouetteMat = new THREE.MeshBasicMaterial({ color: "#262030" });

    const wheels = [];
    const headlightMats = [];
    const headlightSprites = [];
    const headlightCones = [];
    const tailMats = [];
    const tailSprites = [];

    const carLen = 13.6;
    const carW = 2.58;
    const floorY = 0.92;
    const bodyH = 2.48;
    const roofPeakY = floorY + bodyH + 0.32;

    function buildBogie(parent, localX) {
      const bogie = new THREE.Group();
      bogie.position.set(localX, 0, 0);

      // Bogie steel frame spanning between wheels
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.26, 1.56), steelMat);
      frame.position.y = W.RAIL_TOP_Y + 0.46;
      bogie.add(frame);

      [-0.82, 0.82].forEach((ax) => {
        const wheelGrp = new THREE.Group();
        wheelGrp.position.set(ax, W.RAIL_TOP_Y + 0.38, 0); // radius 0.38 => bottom sits flush at Y=0.14!

        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.48, 8), steelMat);
        axle.rotation.x = Math.PI / 2;
        wheelGrp.add(axle);

        [-W.RAIL_GAUGE * 0.5, W.RAIL_GAUGE * 0.5].forEach((wz) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.11, 14), wheelMat);
          w.rotation.x = Math.PI / 2;
          w.position.z = wz;
          wheelGrp.add(w);
        });

        bogie.add(wheelGrp);
        wheels.push(wheelGrp);
      });

      parent.add(bogie);
    }

    function buildCar(centerX, isFrontCar) {
      const car = new THREE.Group();
      car.position.x = centerX;

      // Underframe skirt & equipment pods
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(carLen, 0.24, carW - 0.14), steelMat);
      skirt.position.y = floorY - 0.12;
      car.add(skirt);
      const battery = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 1.85), steelMat);
      battery.position.set(0, floorY - 0.36, 0);
      car.add(battery);

      buildBogie(car, -4.1);
      buildBogie(car, 4.1);

      // Lower green & upper cream side shell
      const bodyGeo = new THREE.BoxGeometry(carLen, bodyH, carW);
      const bodyMesh = new THREE.Mesh(bodyGeo, [
        greenMat,
        greenMat,
        roofMat,
        steelMat,
        bodySideMat,
        bodySideMat,
      ]);
      bodyMesh.position.y = floorY + bodyH * 0.5;
      car.add(bodyMesh);

      // Recessed warm illuminated windows + mullions + passenger silhouettes
      const winCount = 6;
      const winSpacing = 1.92;
      [-1, 1].forEach((sideSign) => {
        for (let i = 0; i < winCount; i++) {
          const wx = (i - (winCount - 1) * 0.5) * winSpacing;
          const wy = floorY + 1.62;
          const wz = sideSign * (carW * 0.5 + 0.015);

          // Glowing window frame
          const win = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.94), windowGlassMat);
          win.position.set(wx, wy, wz);
          if (sideSign < 0) win.rotation.y = Math.PI;
          car.add(win);

          // Window frame center divider
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.04), steelMat);
          mullion.position.set(wx, wy, wz + sideSign * 0.01);
          car.add(mullion);

          // Occasional subtle passenger head/shoulder silhouette reading or watching the sea
          if ((i + (isFrontCar ? 1 : 0)) % 2 === 0 || i === 3) {
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), silhouetteMat);
            head.position.set(wx + (i % 3 === 0 ? -0.25 : 0.2), wy - 0.08, wz + sideSign * 0.008);
            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.02), silhouetteMat);
            torso.position.set(head.position.x, wy - 0.32, wz + sideSign * 0.008);
            car.add(head, torso);
          }
        }
      });

      // Curved rounded roof cap
      const roofGeo = new THREE.CylinderGeometry(carW * 0.51, carW * 0.51, carLen + 0.14, 16, 1, false, 0, Math.PI);
      roofGeo.rotateZ(Math.PI / 2);
      roofGeo.scale(1.0, 0.28, 1.0);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.y = floorY + bodyH - 0.02;
      car.add(roof);

      // Rooftop AC units with louvered vents
      [-3.4, 3.4].forEach((ax) => {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 1.48), createToon({ color: "#b6bac2", rimStrength: 0.5 }));
        ac.position.set(ax, roofPeakY + 0.16, 0);
        car.add(ac);
        const vent = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.96), steelMat);
        vent.position.set(ax, roofPeakY + 0.36, 0);
        car.add(vent);
      });

      // Front/rear cab face with windshield, destination board, twin lamps & wipers
      const endSign = isFrontCar ? 1 : -1;
      const cabX = endSign * (carLen * 0.5);

      const upperFace = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.18, carW - 0.04), creamMat);
      upperFace.position.set(cabX, floorY + 1.88, 0);
      car.add(upperFace);
      const lowerFace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.24, carW - 0.04), greenMat);
      lowerFace.position.set(cabX, floorY + 0.62, 0);
      car.add(lowerFace);

      // Brass belt stripe wrapping across cab nose
      const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, carW + 0.02), brassMat);
      noseStripe.position.set(cabX, floorY + 1.24, 0);
      car.add(noseStripe);

      // Twin cab windshields glowing warmly inside
      [-0.64, 0.64].forEach((wz) => {
        const fWin = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.72), windowGlassMat);
        fWin.rotation.y = endSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        fWin.position.set(cabX + endSign * 0.075, floorY + 1.82, wz);
        car.add(fWin);
      });

      // Illuminated destination roll-sign: 鎌倉 ⇄ 江ノ島
      const destBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(1.16, 0.28),
        new THREE.MeshBasicMaterial({ map: destTex })
      );
      destBoard.rotation.y = endSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      destBoard.position.set(cabX + endSign * 0.08, floorY + 2.32, 0);
      car.add(destBoard);

      // Twin outer Headlights + Red Tail lamps + volumetric light cones
      [-0.78, 0.78].forEach((lz) => {
        const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12), brassMat);
        bezel.rotation.z = Math.PI / 2;
        bezel.position.set(cabX + endSign * 0.08, floorY + 0.78, lz);
        car.add(bezel);

        const hlMat = new THREE.MeshBasicMaterial({ color: "#fff7db" });
        const hl = new THREE.Mesh(new THREE.CircleGeometry(0.115, 12), hlMat);
        hl.rotation.y = endSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        hl.position.set(cabX + endSign * 0.15, floorY + 0.78, lz);
        car.add(hl);

        const hlSprMat = new THREE.SpriteMaterial({
          map: glowWarmTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.0,
        });
        const hlSpr = new THREE.Sprite(hlSprMat);
        hlSpr.position.set(cabX + endSign * 0.35, floorY + 0.78, lz);
        hlSpr.scale.set(2.8, 2.8, 1);
        car.add(hlSpr);

        const tlSprMat = new THREE.SpriteMaterial({
          map: glowRedTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.0,
        });
        const tlSpr = new THREE.Sprite(tlSprMat);
        tlSpr.position.set(cabX + endSign * 0.35, floorY + 0.78, lz);
        tlSpr.scale.set(2.1, 2.1, 1);
        car.add(tlSpr);

        headlightMats.push({ mat: hlMat, endSign });
        headlightSprites.push({ mat: hlSprMat, endSign });
        tailMats.push({ mat: hlMat, endSign });
        tailSprites.push({ mat: tlSprMat, endSign });
      });

      // Soft volumetric headlight beam cone projecting along track direction
      const coneGeo = new THREE.ConeGeometry(3.2, 22.0, 16, 1, true);
      coneGeo.translate(0, -11.0, 0);
      coneGeo.rotateZ(endSign > 0 ? Math.PI / 2 : -Math.PI / 2);
      const coneMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uOpacity: { value: 0.0 },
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
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          void main() {
            float fade = pow(clamp(vUv.y, 0.0, 1.0), 1.8);
            float rim = pow(abs(dot(vNormalV, vViewDir)), 1.6);
            gl_FragColor = vec4(vec3(1.0, 0.90, 0.65), fade * rim * 0.22 * uOpacity);
          }
        `,
      });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(cabX + endSign * 0.3, floorY + 0.78, 0);
      cone.rotation.z = endSign > 0 ? -0.06 : 0.06;
      car.add(cone);
      headlightCones.push({ mat: coneMat, endSign });

      // Articulated diamond Pantograph on Car 1 touching wire EXACTLY at Y = 5.45!
      if (isFrontCar) {
        const pBaseY = roofPeakY + 0.05;
        const pTopY = W.WIRE_CONTACT_Y;
        const midY = (pBaseY + pTopY) * 0.5;
        const pGroup = new THREE.Group();
        pGroup.position.set(0.0, 0, 0);

        const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.25), steelMat);
        baseFrame.position.y = pBaseY;
        pGroup.add(baseFrame);

        [-0.42, 0.42].forEach((pz) => {
          const lowerA = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 5), steelMat);
          lowerA.position.set(-0.34, (pBaseY + midY) * 0.5, pz);
          lowerA.rotation.z = -0.68;
          const lowerB = lowerA.clone();
          lowerB.position.x = 0.34;
          lowerB.rotation.z = 0.68;
          const upperA = lowerA.clone();
          upperA.position.set(-0.34, (midY + pTopY) * 0.5, pz);
          upperA.rotation.z = 0.68;
          const upperB = upperA.clone();
          upperB.position.set(0.34, (midY + pTopY) * 0.5, pz);
          upperB.rotation.z = -0.68;
          pGroup.add(lowerA, lowerB, upperA, upperB);
        });

        // Collector shoe sliding flush along contact wire at Y = 5.45
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.48), wheelMat);
        shoe.position.y = pTopY - 0.01;
        pGroup.add(shoe);

        car.add(pGroup);
      }

      // Soft emissive interior ceiling glow bounce strip
      const strip = new THREE.Mesh(new THREE.BoxGeometry(carLen - 1.2, 0.06, 0.4), interiorGlowMat);
      strip.position.y = floorY + bodyH - 0.15;
      car.add(strip);

      root.add(car);
    }

    buildCar(7.15, true);  // East-facing front car
    buildCar(-7.15, false); // West-facing rear car

    // Flexible rubber inter-car gangway bellows
    const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.25, 1.85), steelMat);
    bellows.position.set(0, floorY + 1.22, 0);
    root.add(bellows);

    // Blue-white electric arc spark sprite on pantograph
    const sparkMat = new THREE.SpriteMaterial({
      map: sparkTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.0,
    });
    const spark = new THREE.Sprite(sparkMat);
    spark.position.set(7.15, W.WIRE_CONTACT_Y, 0);
    spark.scale.set(2.4, 2.4, 1);
    root.add(spark);

    // Subtle moving warm ground light pool under train at night
    const trainLight = new THREE.PointLight("#ffd696", 0, 22, 1.6);
    trainLight.position.set(0, 2.0, 2.8);
    root.add(trainLight);

    scene.add(root);

    return {
      root,
      update(t, trainState, atmo) {
        root.visible = trainState.visible;
        root.position.x = trainState.x;

        // Subtle rail joint vertical micro-rocking
        root.position.y = Math.sin(trainState.x * 0.65) * 0.012;
        root.rotation.x = Math.sin(trainState.x * 0.42 + 1.2) * 0.004;

        // Rotate wheels proportionally to exact rail travel distance!
        const wheelAngle = -trainState.x / 0.38;
        for (let i = 0; i < wheels.length; i++) {
          wheels[i].rotation.z = wheelAngle;
        }

        // Glow intensity lifts dramatically from dusk into midnight Last Train
        const nightBoost = MathU.lerp(0.32, 1.45, atmo.windowGlow);
        windowGlassMat.uniforms.uEmissiveStrength.value = nightBoost;
        trainLight.intensity = trainState.visible ? atmo.windowGlow * 3.2 : 0.0;

        // Flip Headlight vs Red Tail Lamps according to travel direction (+1 or -1)
        const dir = trainState.dir;
        for (let i = 0; i < headlightSprites.length; i++) {
          const isHead = headlightSprites[i].endSign === dir;
          headlightSprites[i].mat.opacity = isHead ? MathU.lerp(0.65, 1.0, atmo.lampGlow) : 0.0;
          tailSprites[i].mat.opacity = isHead ? 0.0 : MathU.lerp(0.75, 1.0, atmo.lampGlow);
          headlightMats[i].mat.color.setHex(isHead ? 0xfff5cc : 0xff3b30);
        }
        for (let i = 0; i < headlightCones.length; i++) {
          const isHead = headlightCones[i].endSign === dir;
          headlightCones[i].mat.uniforms.uOpacity.value = isHead ? MathU.lerp(0.45, 1.0, atmo.lampGlow) : 0.0;
        }

        // Brief poetic blue-white pantograph sparks passing catenary supports
        const sparkHit = Math.abs(Math.sin(t * 27.3)) > 0.965 && trainState.visible;
        sparkMat.opacity = sparkHit ? 0.95 : 0.0;
        spark.scale.setScalar(sparkHit ? 1.8 + Math.sin(t * 80.0) * 0.9 : 0.1);
      },
    };
  }

  window.AnimeFilm.World = window.AnimeFilm.World || {};
  window.AnimeFilm.World.buildTrain = buildTrain;
})();