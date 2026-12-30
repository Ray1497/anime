(function () {
  const errBanner = document.getElementById("error-banner");
  const errDetail = document.getElementById("error-detail");

  function showError(msg) {
    if (errBanner && errDetail) {
      errDetail.textContent = msg;
      errBanner.hidden = false;
    }
    console.error(msg);
  }

  if (typeof THREE === "undefined") {
    showError("找不到 Three.js 函式庫，請確認網路連線後重新開啟 index.html。");
    return;
  }

  try {
    const canvas = document.getElementById("webgl-canvas");
    const titleEl = document.getElementById("title-overlay");
    const endingEl = document.getElementById("ending-overlay");
    const curtainEl = document.getElementById("fade-curtain");

    const AF = window.AnimeFilm;
    const MathU = AF.Math;
    const postRenderer = AF.Engine.createPostRenderer(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.25, 950);

    // Sky Dome
    const skyMat = AF.Shaders.createSkyMaterial();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(540, 36, 24), skyMat);
    scene.add(skyDome);

    // World modules
    const terrain = AF.World.buildTerrainCoast(scene);
    const railway = AF.World.buildRailway(scene);
    const arch = AF.World.buildArchitecture(scene);
    const foliage = AF.World.buildFoliage(scene);
    const train = AF.World.buildTrain(scene);
    const propsFx = AF.World.buildPropsFx(scene);

    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      postRenderer.resize(w, h);
    });

    let lastNow = performance.now();
    let filmTime = 0.0;

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;
      filmTime = (filmTime + dt) % AF.WORLD.LOOP_DURATION;

      const dirState = AF.Director.evaluateTimeline(filmTime);
      const atmo = MathU.evaluateAtmosphere(dirState.t);

      // Keep sky dome centered on camera for infinite horizon depth
      skyDome.position.copy(camera.position);

      // Camera update
      camera.position.copy(dirState.cameraPos);
      camera.lookAt(dirState.cameraLook);
      if (Math.abs(camera.fov - dirState.fov) > 0.01) {
        camera.fov = dirState.fov;
        camera.updateProjectionMatrix();
      }

      // Sync sky dome shader uniforms
      skyMat.uniforms.uTime.value = atmo.t;
      skyMat.uniforms.uSunDir.value.copy(atmo.sunDir);
      skyMat.uniforms.uMoonDir.value.copy(atmo.moonDir);
      skyMat.uniforms.uZenith.value.copy(atmo.zenith);
      skyMat.uniforms.uMidSky.value.copy(atmo.midSky);
      skyMat.uniforms.uHorizon.value.copy(atmo.horizon);
      skyMat.uniforms.uCloudLit.value.copy(atmo.cloudLit);
      skyMat.uniforms.uCloudShade.value.copy(atmo.cloudShade);
      skyMat.uniforms.uCloudRim.value.copy(atmo.cloudRim);
      skyMat.uniforms.uSunColor.value.copy(atmo.sunColor);
      skyMat.uniforms.uSunGlow.value.copy(atmo.sunGlow);
      skyMat.uniforms.uStars.value = atmo.stars;
      skyMat.uniforms.uMoon.value = atmo.moon;

      // Sync all NPR cel-shaded world materials
      AF.Shaders.updateToonUniforms(atmo);

      // Update dynamic world systems
      terrain.update(atmo.t, atmo, dirState.trainState);
      railway.update(atmo.t, dirState.crossingState);
      arch.update(atmo.t, atmo);
      foliage.update(atmo.t);
      train.update(atmo.t, dirState.trainState, atmo);
      propsFx.update(atmo.t, dt, atmo, dirState.trainState);

      // Film subtitles & seamless fade curtain
      if (titleEl) titleEl.style.opacity = dirState.titleAlpha.toFixed(3);
      if (endingEl) endingEl.style.opacity = dirState.endingAlpha.toFixed(3);
      if (curtainEl) curtainEl.style.opacity = dirState.curtainAlpha.toFixed(3);

      // Render multi-pass post-processed frame
      postRenderer.render(scene, camera, atmo);
    }

    requestAnimationFrame(animate);
  } catch (err) {
    showError("初始化 WebGL 失敗：" + (err && err.message ? err.message : String(err)));
  }
})();