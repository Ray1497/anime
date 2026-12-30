(function () {
  window.AnimeFilm = window.AnimeFilm || {};
  const rng = window.AnimeFilm.Math.createRng(20260401);

  function configureTexture(canvas, repeatX, repeatY, isColor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (repeatX || repeatY) {
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    if (isColor !== false) {
      tex.encoding = THREE.sRGBEncoding;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // Asphalt road with weathered grit, painted white edge line, and dashed yellow center
  function createRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#3f4350";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate & weathered tonal patches
    for (let i = 0; i < 9500; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const s = 1 + rng() * 2.2;
      const v = Math.floor(48 + rng() * 38);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 10},0.34)`;
      ctx.fillRect(x, y, s, s);
    }
    for (let i = 0; i < 36; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 18 + rng() * 55;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, "rgba(35,38,48,0.18)");
      g.addColorStop(1, "rgba(35,38,48,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Tire wear tracks
    ctx.fillStyle = "rgba(30,32,42,0.22)";
    ctx.fillRect(0, 118, 512, 46);
    ctx.fillRect(0, 348, 512, 46);

    // White edge lines (coastal side + rail side)
    ctx.fillStyle = "rgba(232,226,214,0.82)";
    ctx.fillRect(0, 26, 512, 12);
    ctx.fillRect(0, 474, 512, 12);

    // Dashed warm yellow center line
    ctx.fillStyle = "rgba(238,194,96,0.88)";
    ctx.fillRect(42, 249, 210, 14);
    ctx.fillRect(300, 249, 170, 14);

    return configureTexture(c, 22, 1, true);
  }

  // Japanese crossing road zebra stripes / stop line
  function createCrosswalkTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#434756";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(52 + rng() * 34);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 8},0.3)`;
      ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
    }
    ctx.fillStyle = "rgba(238,233,222,0.88)";
    for (let x = 28; x < 484; x += 68) {
      ctx.fillRect(x, 60, 38, 392);
    }
    return configureTexture(c, 1, 1, true);
  }

  // Weathered coastal concrete seawall blocks with salt tide stain at base
  function createSeawallTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, "#b8b4aa");
    grad.addColorStop(0.55, "#9c9a92");
    grad.addColorStop(0.78, "#6f7774");
    grad.addColorStop(1.0, "#435356");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Block joints
    ctx.strokeStyle = "rgba(42,46,50,0.42)";
    ctx.lineWidth = 4;
    for (let y = 0; y < 512; y += 85) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      const off = (Math.floor(y / 85) % 2) * 64;
      for (let x = off; x < 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 85);
        ctx.stroke();
      }
    }

    // Rain streak stains
    for (let i = 0; i < 65; i++) {
      const x = rng() * 512;
      const w = 4 + rng() * 14;
      const h = 90 + rng() * 280;
      const sg = ctx.createLinearGradient(0, 0, 0, h);
      sg.addColorStop(0, "rgba(48,54,52,0.22)");
      sg.addColorStop(1, "rgba(48,54,52,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(x, 0, w, h);
    }

    // Speckle noise
    for (let i = 0; i < 5500; i++) {
      const v = rng() > 0.5 ? 220 : 50;
      ctx.fillStyle = `rgba(${v},${v},${v - 5},0.12)`;
      ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
    }

    return configureTexture(c, 28, 1, true);
  }

  // Railway crushed granite ballast
  function createBallastTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#5f5d5b";
    ctx.fillRect(0, 0, 512, 512);
    const tones = ["#78736c", "#4b4a4c", "#8f887d", "#585552", "#69645f"];
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
      const x = rng() * 512;
      const y = rng() * 512;
      ctx.fillRect(x, y, 2 + rng() * 5, 2 + rng() * 4);
    }
    return configureTexture(c, 32, 1, true);
  }

  // Japanese ceramic kawara roof tiles
  function createRoofTileTexture(baseHex, highlightHex, darkHex) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = baseHex || "#2e3c52";
    ctx.fillRect(0, 0, 256, 256);

    const tileW = 32;
    const tileH = 26;
    for (let y = 0; y < 256; y += tileH) {
      for (let x = 0; x < 256; x += tileW) {
        const g = ctx.createLinearGradient(x, y, x + tileW, y);
        g.addColorStop(0.0, darkHex || "#1d2738");
        g.addColorStop(0.35, baseHex || "#2e3c52");
        g.addColorStop(0.65, highlightHex || "#465874");
        g.addColorStop(1.0, darkHex || "#1d2738");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, tileW, tileH - 2);

        ctx.fillStyle = "rgba(12,16,28,0.45)";
        ctx.fillRect(x, y + tileH - 3, tileW, 3);
      }
    }
    return configureTexture(c, 3, 2, true);
  }

  // Diagonal yellow/black Japanese railroad crossing stripes
  function createHazardStripeTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f2c138";
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = "#1c1f26";
    for (let x = -128; x < 640; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 0);
      ctx.lineTo(x - 16, 128);
      ctx.lineTo(x - 48, 128);
      ctx.closePath();
      ctx.fill();
    }
    return configureTexture(c, 3, 1, true);
  }

  // Japanese warning sign: 踏切注意 / 汐風ヶ丘
  function createSignTexture(text, subText, bgColor, fgColor, borderColor) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor || "#f4efe4";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = borderColor || "#222b38";
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 172);

    ctx.fillStyle = fgColor || "#1c2230";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 76px 'Noto Serif JP', 'Hiragino Kaku Gothic ProN', 'Microsoft JhengHei', sans-serif";
    ctx.fillText(text, 256, subText ? 80 : 98);
    if (subText) {
      ctx.font = "500 32px 'Georgia', serif";
      ctx.fillStyle = fgColor || "#30405a";
      ctx.fillText(subText, 256, 142);
    }
    return configureTexture(c, 0, 0, true);
  }

  // Glowing Japanese vending machine facade (emissive + diffuse)
  function createVendingTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    // Cabinet frame
    ctx.fillStyle = "#e8e3dc";
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = "#d93f3b";
    ctx.fillRect(0, 0, 256, 46);
    ctx.fillRect(0, 412, 256, 100);

    // Illuminated showcase window
    const glow = ctx.createLinearGradient(0, 54, 0, 316);
    glow.addColorStop(0, "#eff8ff");
    glow.addColorStop(0.55, "#dff1ff");
    glow.addColorStop(1, "#cfe8f8");
    ctx.fillStyle = glow;
    ctx.fillRect(18, 54, 220, 260);

    // Drink rows
    const bottleColors = [
      "#4ca1e6", "#f0614c", "#74c25e", "#f2b83a", "#e8eef2", "#8e66b8",
      "#368369", "#f28e50", "#c74863", "#50b8c9", "#5c4a3d", "#f0d466",
    ];
    for (let row = 0; row < 3; row++) {
      const y = 78 + row * 82;
      ctx.fillStyle = "#b4cad9";
      ctx.fillRect(20, y + 50, 216, 6);
      for (let col = 0; col < 7; col++) {
        const bx = 28 + col * 29;
        const color = bottleColors[(row * 7 + col) % bottleColors.length];
        ctx.fillStyle = color;
        ctx.fillRect(bx, y + 10, 18, 38);
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fillRect(bx + 3, y + 13, 4, 28);
        // Tiny blue/red cold/hot button strip
        ctx.fillStyle = row === 2 && col >= 5 ? "#e64e44" : "#2f8cd6";
        ctx.fillRect(bx + 1, y + 58, 16, 7);
      }
    }

    // Coin slot / pickup flap
    ctx.fillStyle = "#333945";
    ctx.fillRect(28, 336, 98, 54);
    ctx.fillStyle = "#8ee3a2";
    ctx.fillRect(160, 342, 42, 16);
    ctx.fillStyle = "#22252e";
    ctx.fillRect(28, 428, 200, 62);

    // Subtle graphic stripe
    ctx.fillStyle = "#fff5ea";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("冷たい飲料", 128, 31);

    return configureTexture(c, 0, 0, true);
  }

  // Enoden-inspired side livery texture with brass stripe, subtle rivet panel seams
  function createTrainSideTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext("2d");

    // Cream upper body
    ctx.fillStyle = "#f2ead6";
    ctx.fillRect(0, 0, 1024, 132);
    // Classic Enoden forest green lower body
    ctx.fillStyle = "#20523b";
    ctx.fillRect(0, 132, 1024, 124);
    // Gold/brass horizontal pinstripe
    ctx.fillStyle = "#dfb352";
    ctx.fillRect(0, 126, 1024, 10);
    ctx.fillRect(0, 142, 1024, 4);
    // Subtle shading at lower skirt
    const sg = ctx.createLinearGradient(0, 215, 0, 256);
    sg.addColorStop(0, "rgba(12,26,20,0)");
    sg.addColorStop(1, "rgba(10,20,16,0.45)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 215, 1024, 41);
    // Vertical panel & door seams
    ctx.strokeStyle = "rgba(15,28,22,0.28)";
    ctx.lineWidth = 3;
    const doorXs = [150, 224, 512 - 37, 512 + 37, 800, 874];
    for (let i = 0; i < doorXs.length; i++) {
      ctx.beginPath();
      ctx.moveTo(doorXs[i], 8);
      ctx.lineTo(doorXs[i], 246);
      ctx.stroke();
    }
    // Classic emblem badge
    ctx.fillStyle = "#dfb352";
    ctx.fillRect(490, 166, 44, 24);
    ctx.fillStyle = "#1a3c2c";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("305", 512, 183);

    return configureTexture(c, 0, 0, true);
  }

  // Destination roll-sign glowing header: 鎌倉 ⇄ 江ノ島
  function createTrainDestTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1a1e24";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#ffe5a8";
    ctx.font = "bold 30px 'Noto Serif JP', 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("鎌倉 ⇄ 江ノ島", 128, 33);
    return configureTexture(c, 0, 0, true);
  }

  // House glowing warm window texture with shoji mullions & subtle curtain silhouette
  function createWindowTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#ffe8b8");
    g.addColorStop(0.5, "#ffd085");
    g.addColorStop(1, "#e8a65a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    // Curtains edge shadow
    ctx.fillStyle = "rgba(180,108,64,0.34)";
    ctx.fillRect(0, 0, 22, 128);
    ctx.fillRect(106, 0, 22, 128);
    // Wooden shoji mullions
    ctx.fillStyle = "#4d382c";
    ctx.fillRect(60, 0, 8, 128);
    ctx.fillRect(0, 60, 128, 8);
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#3b2c24";
    ctx.strokeRect(4, 4, 120, 120);
    return configureTexture(c, 0, 0, true);
  }

  // Soft radial glow sprite for headlights, crossing red lamps, lanterns, fireflies
  function createGlowSpriteTexture(innerColor, outerColor) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, innerColor || "rgba(255,255,255,1.0)");
    g.addColorStop(0.28, outerColor || "rgba(255,210,140,0.65)");
    g.addColorStop(0.65, "rgba(255,160,90,0.14)");
    g.addColorStop(1.0, "rgba(0,0,0,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return configureTexture(c, 0, 0, true);
  }

  // Delicate sakura petal cutout texture
  function createPetalTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 64, 64);
    const g = ctx.createRadialGradient(32, 36, 4, 32, 30, 28);
    g.addColorStop(0, "#ffe8ef");
    g.addColorStop(0.65, "#ffb8cc");
    g.addColorStop(1, "#f28aa8");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(32, 56);
    ctx.bezierCurveTo(6, 42, 6, 12, 26, 10);
    ctx.lineTo(32, 19);
    ctx.lineTo(38, 10);
    ctx.bezierCurveTo(58, 12, 58, 42, 32, 56);
    ctx.closePath();
    ctx.fill();
    return configureTexture(c, 0, 0, true);
  }

  // Subtle Japanese wood siding texture
  function createWoodSidingTexture(colorHex) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = colorHex || "#634c3c";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 24) {
      ctx.fillStyle = `rgba(255,235,215,${(0.03 + rng() * 0.06).toFixed(3)})`;
      ctx.fillRect(0, y, 256, 20);
      ctx.fillStyle = "rgba(24,16,12,0.38)";
      ctx.fillRect(0, y + 21, 256, 3);
    }
    return configureTexture(c, 2, 1, true);
  }

  window.AnimeFilm.Textures = {
    createRoadTexture,
    createCrosswalkTexture,
    createSeawallTexture,
    createBallastTexture,
    createRoofTileTexture,
    createHazardStripeTexture,
    createSignTexture,
    createVendingTexture,
    createTrainSideTexture,
    createTrainDestTexture,
    createWindowTexture,
    createGlowSpriteTexture,
    createPetalTexture,
    createWoodSidingTexture,
  };
})();
